-- =============================================================================
-- 008: Dukungan Aplikasi Mobile (Sequence Penomoran, Donasi Hapus Akun,
--      Penanda deleted_at, dan RPC ringkasan_bendahara)
-- Idempoten: aman dijalankan ulang.
-- =============================================================================

-- 1. Tambah nilai 'donasi' pada enum metode penarikan
ALTER TYPE public.metode_penarikan_type ADD VALUE IF NOT EXISTS 'donasi';

-- 2. Sequence otomatis agar penomoran tidak bentrok saat akses bersamaan
DO $$
DECLARE
  v_next bigint;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_sequences
    WHERE schemaname = 'public' AND sequencename = 'seq_no_buku_tabungan'
  ) THEN
    SELECT GREATEST(
      211,
      COALESCE(MAX((regexp_match(no_buku_tabungan, '(\d+)'))[1]::bigint), 210) + 1
    )
    INTO v_next
    FROM public.nasabah;
    EXECUTE format(
      'CREATE SEQUENCE public.seq_no_buku_tabungan START WITH %s INCREMENT BY 1',
      v_next
    );
  END IF;
END $$;

ALTER TABLE public.nasabah
  ALTER COLUMN no_buku_tabungan
  SET DEFAULT ('BSS-' || lpad(nextval('public.seq_no_buku_tabungan')::text, 4, '0'));
ALTER SEQUENCE public.seq_no_buku_tabungan OWNED BY public.nasabah.no_buku_tabungan;
GRANT USAGE, SELECT ON SEQUENCE public.seq_no_buku_tabungan TO authenticated;

DO $$
DECLARE
  v_next bigint;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_sequences
    WHERE schemaname = 'public' AND sequencename = 'seq_no_transaksi_setoran'
  ) THEN
    SELECT GREATEST(
      1,
      COALESCE(MAX((regexp_match(no_transaksi, '(\d+)'))[1]::bigint), 0) + 1
    )
    INTO v_next
    FROM public.setoran_nasabah;
    EXECUTE format(
      'CREATE SEQUENCE public.seq_no_transaksi_setoran START WITH %s INCREMENT BY 1',
      v_next
    );
  END IF;
END $$;

ALTER TABLE public.setoran_nasabah
  ALTER COLUMN no_transaksi
  SET DEFAULT ('ST-' || lpad(nextval('public.seq_no_transaksi_setoran')::text, 7, '0'));
ALTER SEQUENCE public.seq_no_transaksi_setoran OWNED BY public.setoran_nasabah.no_transaksi;
GRANT USAGE, SELECT ON SEQUENCE public.seq_no_transaksi_setoran TO authenticated;

DO $$
DECLARE
  v_next bigint;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_sequences
    WHERE schemaname = 'public' AND sequencename = 'seq_no_penarikan'
  ) THEN
    SELECT GREATEST(
      1,
      COALESCE(MAX((regexp_match(no_penarikan, '(\d+)'))[1]::bigint), 0) + 1
    )
    INTO v_next
    FROM public.penarikan_saldo;
    EXECUTE format(
      'CREATE SEQUENCE public.seq_no_penarikan START WITH %s INCREMENT BY 1',
      v_next
    );
  END IF;
END $$;

ALTER TABLE public.penarikan_saldo
  ALTER COLUMN no_penarikan
  SET DEFAULT ('TRK-' || lpad(nextval('public.seq_no_penarikan')::text, 7, '0'));
ALTER SEQUENCE public.seq_no_penarikan OWNED BY public.penarikan_saldo.no_penarikan;
GRANT USAGE, SELECT ON SEQUENCE public.seq_no_penarikan TO authenticated;

-- 3. Izinkan nominal < 2000 khusus untuk metode 'donasi'
ALTER TABLE public.penarikan_saldo DROP CONSTRAINT IF EXISTS chk_nominal_penarikan;
ALTER TABLE public.penarikan_saldo
  ADD CONSTRAINT chk_nominal_penarikan
  CHECK (nominal > 0 AND (metode::text = 'donasi' OR nominal >= 2000));

CREATE OR REPLACE FUNCTION private.validate_penarikan_saldo()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_status public.status_pendaftaran_type;
  v_kredit numeric(14, 2);
  v_debet  numeric(14, 2);
  v_saldo  numeric(14, 2);
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT status_pendaftaran INTO v_status
    FROM public.nasabah
    WHERE id = NEW.nasabah_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Rekening nasabah tidak ditemukan.';
    END IF;

    IF v_status IS DISTINCT FROM 'aktif'::public.status_pendaftaran_type THEN
      RAISE EXCEPTION 'Hanya rekening nasabah aktif yang dapat melakukan penarikan saldo.';
    END IF;

    IF NEW.nominal IS NULL OR NEW.nominal <= 0 THEN
      RAISE EXCEPTION 'Nominal penarikan harus lebih dari Rp 0.';
    END IF;

    IF NEW.metode IN ('bank'::public.metode_penarikan_type, 'ewallet'::public.metode_penarikan_type)
       AND NEW.nominal < 10000 THEN
      RAISE EXCEPTION 'Minimal penarikan melalui E-Wallet atau Transfer Bank adalah Rp 10.000 karena biaya dan pajak administrasi.';
    ELSIF NEW.metode = 'tunai'::public.metode_penarikan_type
       AND NEW.nominal < 2000 THEN
      RAISE EXCEPTION 'Minimal penarikan tunai adalah Rp 2.000.';
    END IF;

    SELECT COALESCE(SUM(COALESCE(nilai_realisasi, estimasi_nilai_total)), 0)
    INTO v_kredit
    FROM public.setoran_nasabah
    WHERE nasabah_id = NEW.nasabah_id
      AND status_verifikasi = 'terverifikasi'::public.status_verifikasi_setoran_type;

    SELECT COALESCE(SUM(nominal), 0)
    INTO v_debet
    FROM public.penarikan_saldo
    WHERE nasabah_id = NEW.nasabah_id
      AND status IN ('selesai'::public.status_penarikan_type, 'menunggu'::public.status_penarikan_type);

    v_saldo := GREATEST(0, v_kredit - v_debet);
    IF NEW.nominal > v_saldo THEN
      RAISE EXCEPTION 'Saldo tidak mencukupi (tersedia Rp %, diminta Rp %).', v_saldo, NEW.nominal;
    END IF;

    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.nasabah_id IS DISTINCT FROM OLD.nasabah_id OR NEW.nominal IS DISTINCT FROM OLD.nominal THEN
      RAISE EXCEPTION 'Nominal dan pemilik penarikan tidak dapat diubah setelah tercatat.';
    END IF;
    IF OLD.status IN ('selesai'::public.status_penarikan_type, 'ditolak'::public.status_penarikan_type)
       AND NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Status penarikan yang sudah final tidak dapat diubah kembali.';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

-- 4. Kolom penanda penghapusan (anonimasi) akun
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz NULL;

-- 5. RPC ringkasan keuangan untuk Bendahara/Admin
CREATE OR REPLACE FUNCTION public.ringkasan_bendahara()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role text;
  v_kewajiban_wadiah numeric(14, 2);
  v_total_nasabah bigint;
  v_nasabah_aktif bigint;
  v_nasabah_menunggu bigint;
  v_stok_gudang_kg numeric(14, 3);
  v_estimasi_gudang_rp numeric(14, 2);
  v_total_berat_terkelola_kg numeric(14, 3);
  v_kas_operasional_bss numeric(14, 2);
  v_penarikan_menunggu_jumlah bigint;
  v_penarikan_menunggu_rp numeric(14, 2);
  v_setoran_menunggu_jumlah bigint;
  v_setoran_menunggu_rp numeric(14, 2);
BEGIN
  v_role := COALESCE(private.current_user_role()::text, '');
  IF v_role NOT IN ('bendahara', 'admin') THEN
    RAISE EXCEPTION 'Akses ditolak: hanya bendahara atau admin yang dapat mengakses ringkasan keuangan.';
  END IF;

  SELECT
    COALESCE(SUM(saldo_akhir), 0),
    COUNT(*),
    COUNT(*) FILTER (WHERE status_pendaftaran = 'aktif'),
    COUNT(*) FILTER (WHERE status_pendaftaran = 'menunggu')
  INTO
    v_kewajiban_wadiah,
    v_total_nasabah,
    v_nasabah_aktif,
    v_nasabah_menunggu
  FROM public.nasabah;

  SELECT
    COALESCE(SUM(berat_kg) FILTER (WHERE status_penjualan = 'belum_terjual'), 0),
    COALESCE(SUM(estimasi_nilai_total) FILTER (WHERE status_penjualan = 'belum_terjual'), 0),
    COALESCE(SUM(berat_kg), 0),
    COUNT(*) FILTER (WHERE status_verifikasi = 'menunggu_verifikasi'),
    COALESCE(SUM(estimasi_nilai_total) FILTER (WHERE status_verifikasi = 'menunggu_verifikasi'), 0)
  INTO
    v_stok_gudang_kg,
    v_estimasi_gudang_rp,
    v_total_berat_terkelola_kg,
    v_setoran_menunggu_jumlah,
    v_setoran_menunggu_rp
  FROM public.setoran_nasabah;

  SELECT COALESCE(SUM(selisih_kas_bss), 0)
  INTO v_kas_operasional_bss
  FROM public.penjualan_pengepul;

  SELECT
    COUNT(*) FILTER (WHERE status = 'menunggu'),
    COALESCE(SUM(nominal) FILTER (WHERE status = 'menunggu'), 0)
  INTO
    v_penarikan_menunggu_jumlah,
    v_penarikan_menunggu_rp
  FROM public.penarikan_saldo;

  RETURN jsonb_build_object(
    'kewajiban_wadiah', v_kewajiban_wadiah,
    'total_nasabah', v_total_nasabah,
    'nasabah_aktif', v_nasabah_aktif,
    'nasabah_menunggu', v_nasabah_menunggu,
    'stok_gudang_kg', v_stok_gudang_kg,
    'estimasi_gudang_rp', v_estimasi_gudang_rp,
    'total_berat_terkelola_kg', v_total_berat_terkelola_kg,
    'kas_operasional_bss', v_kas_operasional_bss,
    'penarikan_menunggu_jumlah', v_penarikan_menunggu_jumlah,
    'penarikan_menunggu_rp', v_penarikan_menunggu_rp,
    'setoran_menunggu_jumlah', v_setoran_menunggu_jumlah,
    'setoran_menunggu_rp', v_setoran_menunggu_rp
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ringkasan_bendahara() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ringkasan_bendahara() TO authenticated;
