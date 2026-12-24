import { useCallback, useState } from "react";
import type { PendingUpload } from "@/components/workspace/asset-items";
import { type Asset, api, errorMessage } from "@/lib/services";

let nextId = 1;

/** Uploads files at once and keeps the ones that failed on screen. */
export function useAssetUploads(onUploaded: (asset: Asset) => void) {
  const [uploads, setUploads] = useState<PendingUpload[]>([]);

  const dismiss = useCallback(
    (id: string) => setUploads((all) => all.filter((up) => up.id !== id)),
    [],
  );

  const upload = useCallback(
    async (files: Iterable<File>) => {
      const batch = Array.from(files, (file) => ({
        file,
        id: `upload-${nextId++}`,
      }));
      setUploads((all) => [
        ...batch.map(({ file, id }) => ({ id, name: file.name })),
        ...all,
      ]);
      await Promise.all(
        batch.map(async ({ file, id }) => {
          try {
            onUploaded(await api.assets.upload(file));
            dismiss(id);
          } catch (error) {
            setUploads((all) =>
              all.map((up) =>
                up.id === id ? { ...up, error: errorMessage(error) } : up,
              ),
            );
          }
        }),
      );
    },
    [onUploaded, dismiss],
  );

  return { uploads, upload, dismiss };
}
