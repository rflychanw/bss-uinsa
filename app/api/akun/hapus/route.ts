import { NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  createSupabaseClientForRequest,
} from "@/lib/supabase/server";

const BUCKET_BUKTI = "bukti-pendaftaran";

export async function POST(request: Request) {
  let user: { id: string; email?: string } | null = null;
  let authError: Error | null = null;

  try {
    const ctx = await createSupabaseClientForRequest(request);
    user = ctx.user;
    authError = ctx.authError;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        pesan:
          err instanceof Error
            ? err.message
            : "Konfigurasi server Supabase belum lengkap.",
      },
      { status: 500 }
    );
  }

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, pesan: "Autentikasi diperlukan." },
      { status: 401 }
    );
  }

  let body: { pilihanSaldo?: string; konfirmasi?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Format data permintaan tidak valid." },
      { status: 400 }
    );
  }

  if ((body.konfirmasi || "").trim().toUpperCase() !== "HAPUS") {
    return NextResponse.json(
      { ok: false, pesan: "Konfirmasi harus diisi dengan teks HAPUS." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();

  const { data: userRow, error: userErr } = await admin
    .from("users")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (userErr || !userRow) {
    return NextResponse.json(
      { ok: false, pesan: "Profil akun tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!userRow.is_active) {
    return NextResponse.json(
      { ok: false, pesan: "Akun sudah tidak aktif." },
      { status: 403 }
    );
  }

  if (userRow.role !== "nasabah") {
    return NextResponse.json(
      {
        ok: false,
        pesan: "Hanya akun nasabah yang dapat dihapus melalui fitur ini.",
      },
      { status: 403 }
    );
  }

  const { data: nasabahRow, error: nasabahErr } = await admin
    .from("nasabah")
    .select(
      "id, no_buku_tabungan, saldo_akhir, bukti_bayar_url, bukti_ig_bss_url, bukti_ig_lab_url"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (nasabahErr || !nasabahRow) {
    return NextResponse.json(
      { ok: false, pesan: "Rekening nasabah tidak ditemukan." },
      { status: 404 }
    );
  }

  const [pendingPenarikanRes, pendingSetoranRes, saldoViewRes] =
    await Promise.all([
      admin
        .from("penarikan_saldo")
        .select("id", { count: "exact", head: true })
        .eq("nasabah_id", nasabahRow.id)
        .eq("status", "menunggu"),
      admin
        .from("setoran_nasabah")
        .select("id", { count: "exact", head: true })
        .eq("nasabah_id", nasabahRow.id)
        .eq("status_verifikasi", "menunggu_verifikasi"),
      admin
        .from("v_saldo_dan_keaktifan_nasabah")
        .select("saldo_tersedia")
        .eq("nasabah_id", nasabahRow.id)
        .maybeSingle(),
    ]);

  if (
    (pendingPenarikanRes.count ?? 0) > 0 ||
    (pendingSetoranRes.count ?? 0) > 0
  ) {
    return NextResponse.json(
      {
        ok: false,
        kode: "MASIH_DIPROSES",
        pesan:
          "Masih ada transaksi yang sedang diproses. Tunggu sampai selesai sebelum menghapus akun.",
      },
      { status: 409 }
    );
  }

  const saldoTersedia = Math.max(
    0,
    Number(saldoViewRes.data?.saldo_tersedia ?? nasabahRow.saldo_akhir ?? 0)
  );

  if (saldoTersedia > 0 && body.pilihanSaldo !== "donasi") {
    return NextResponse.json(
      {
        ok: false,
        kode: "SALDO_MASIH_ADA",
        saldo: saldoTersedia,
        pesan:
          "Saldo tabungan masih tersedia. Tarik saldo terlebih dahulu atau pilih donasikan ke BSS.",
      },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  let didonasikan = 0;

  if (saldoTersedia > 0 && body.pilihanSaldo === "donasi") {
    const { error: donasiErr } = await admin.from("penarikan_saldo").insert({
      nasabah_id: nasabahRow.id,
      validator_id: null,
      nominal: saldoTersedia,
      metode: "donasi",
      tujuan_pencairan: "Donasi ke Bank Sampah Syariah",
      catatan: "Donasi saldo saat penghapusan akun",
      status: "selesai",
      tanggal_pengajuan: nowIso,
      tanggal_validasi: nowIso,
    });

    if (donasiErr) {
      return NextResponse.json(
        {
          ok: false,
          pesan: `Gagal mencatat donasi saldo: ${donasiErr.message}`,
        },
        { status: 500 }
      );
    }
    didonasikan = saldoTersedia;
  }

  const shortId = user.id.replace(/-/g, "").slice(0, 8);
  const anonEmail = `terhapus+${user.id}@bss.invalid`;
  const anonUsername = `terhapus_${shortId}`;

  const buktiPaths = [
    nasabahRow.bukti_bayar_url,
    nasabahRow.bukti_ig_bss_url,
    nasabahRow.bukti_ig_lab_url,
  ].filter(
    (p): p is string =>
      Boolean(p && !p.startsWith("data:") && !p.startsWith("http"))
  );

  if (buktiPaths.length > 0) {
    await admin.storage.from(BUCKET_BUKTI).remove(buktiPaths);
  }

  const { error: updNasabahErr } = await admin
    .from("nasabah")
    .update({
      no_hp: null,
      rekening_pencairan: null,
      bukti_bayar_url: null,
      bukti_ig_bss_url: null,
      bukti_ig_lab_url: null,
    })
    .eq("id", nasabahRow.id);

  if (updNasabahErr) {
    return NextResponse.json(
      { ok: false, pesan: `Gagal menganonimkan nasabah: ${updNasabahErr.message}` },
      { status: 500 }
    );
  }

  const { error: updUserErr } = await admin
    .from("users")
    .update({
      is_active: false,
      deleted_at: nowIso,
      nama_lengkap: "Nasabah Terhapus",
      email: anonEmail,
      username: anonUsername,
    })
    .eq("id", user.id);

  if (updUserErr) {
    return NextResponse.json(
      { ok: false, pesan: `Gagal menonaktifkan profil: ${updUserErr.message}` },
      { status: 500 }
    );
  }

  const { error: authUpdErr } = await admin.auth.admin.updateUserById(user.id, {
    email: anonEmail,
    ban_duration: "876000h",
    user_metadata: { nama_lengkap: "Nasabah Terhapus" },
  });

  if (authUpdErr) {
    return NextResponse.json(
      { ok: false, pesan: `Gagal memblokir login akun: ${authUpdErr.message}` },
      { status: 500 }
    );
  }

  await admin.from("audit_log").insert({
    user_id: user.id,
    action: "hapus_akun_nasabah",
    table_name: "users",
    record_id: user.id,
    old_values: {
      no_buku_tabungan: nasabahRow.no_buku_tabungan,
      saldo_akhir: saldoTersedia,
    },
    new_values: {
      is_active: false,
      deleted_at: nowIso,
      didonasikan,
    },
    ip_address:
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
  });

  return NextResponse.json({
    ok: true,
    didonasikan,
  });
}
