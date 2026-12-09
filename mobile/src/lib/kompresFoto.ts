import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

export type HasilFotoKompres = {
  uri: string;
  dataUrl: string;
  ukuranKB: number;
  namaFile: string;
};

const MAX_DIMENSION = 1280;

async function prosesAsset(
  asset: ImagePicker.ImagePickerAsset,
  prefix: string
): Promise<HasilFotoKompres> {
  const actions: ImageManipulator.Action[] = [];
  if (asset.width && asset.height) {
    if (asset.width >= asset.height && asset.width > MAX_DIMENSION) {
      actions.push({ resize: { width: MAX_DIMENSION } });
    } else if (asset.height > asset.width && asset.height > MAX_DIMENSION) {
      actions.push({ resize: { height: MAX_DIMENSION } });
    }
  } else {
    actions.push({ resize: { width: MAX_DIMENSION } });
  }

  let kualitas = 0.7;
  let hasil = await ImageManipulator.manipulateAsync(asset.uri, actions, {
    compress: kualitas,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });

  // Jika masih di atas ~400 KB, turunkan kualitas bertahap
  while (
    hasil.base64 &&
    Math.ceil((hasil.base64.length * 3) / 4 / 1024) > 400 &&
    kualitas > 0.35
  ) {
    kualitas = Math.max(0.35, kualitas - 0.15);
    hasil = await ImageManipulator.manipulateAsync(asset.uri, actions, {
      compress: kualitas,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    });
  }

  if (!hasil.base64) {
    throw new Error("Gagal membaca hasil kompresi gambar.");
  }

  const ukuranKB = Math.max(
    1,
    Math.round((hasil.base64.length * 3) / 4 / 1024)
  );
  return {
    uri: hasil.uri,
    dataUrl: `data:image/jpeg;base64,${hasil.base64}`,
    ukuranKB,
    namaFile: `${prefix}-${Date.now()}.jpg`,
  };
}

export async function ambilFotoDariKamera(
  prefix: string
): Promise<HasilFotoKompres | null> {
  const izin = await ImagePicker.requestCameraPermissionsAsync();
  if (!izin.granted) {
    throw new Error(
      "Izin kamera diperlukan untuk mengambil foto bukti secara langsung."
    );
  }

  const res = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.9,
  });
  if (res.canceled || !res.assets?.[0]) {
    return null;
  }
  return prosesAsset(res.assets[0], prefix);
}

export async function pilihFotoDariGaleri(
  prefix: string
): Promise<HasilFotoKompres | null> {
  const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!izin.granted) {
    throw new Error(
      "Izin galeri diperlukan untuk memilih tangkapan layar atau bukti."
    );
  }

  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.9,
  });
  if (res.canceled || !res.assets?.[0]) {
    return null;
  }
  return prosesAsset(res.assets[0], prefix);
}
