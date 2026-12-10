// client/src/components/admin/ProductImages.jsx
// Photo manager on the product edit page (admin and employees):
// add several photos, replace, delete, change the order. The first photo is the cover.
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import {
  ACCEPT_PHOTOS,
  MAX_FILE_MB,
  MAX_PHOTOS,
  checkPhotoFile,
  cld,
  uploadPhoto,
} from "../../lib/cloudinary";
import { Card } from "../ui";

// Photos smaller than this look blurry when customers zoom in
const SHARP_WIDTH = 1200;

// Server errors come from axios (err.response); Cloudinary errors are plain Error objects
const readError = (err) => (err.response ? errorMessage(err) : err.message);

const iconBtn =
  "flex h-8 w-8 items-center justify-center rounded-md bg-white/95 text-gray-700 shadow-sm transition hover:bg-white hover:text-ink disabled:opacity-40";

export default function ProductImages({ product }) {
  const { t } = useTranslation();
  const [images, setImages] = useState(product.images || []);
  const [uploads, setUploads] = useState([]); // photos being uploaded: { key, name, preview, progress }
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const addInput = useRef(null);
  const replaceInput = useRef(null);
  const replaceTarget = useRef(null);

  const base = `/admin/products/${product.id}/images`;
  const room = MAX_PHOTOS - images.length - uploads.length;

  const warnIfSmall = (file, photo) => {
    if (photo.width && photo.width < SHARP_WIDTH) {
      toast(
        t("photos.small", { name: file.name, w: photo.width, h: photo.height }),
        {
          icon: "⚠️",
          duration: 6000,
        },
      );
    }
  };

  // Upload one by one so the order stays the same as the selected files
  const addFiles = async (fileList) => {
    const files = [...fileList];
    if (files.length === 0) return;
    if (files.length > room) {
      toast.error(t("photos.full", { max: MAX_PHOTOS }));
      files.splice(Math.max(room, 0));
    }

    for (const file of files) {
      const problem = checkPhotoFile(file);
      if (problem) {
        toast.error(t(problem, { name: file.name, mb: MAX_FILE_MB }));
        continue;
      }

      const key = `${file.name}-${file.size}-${Math.random()}`;
      const preview = URL.createObjectURL(file);
      setUploads((list) => [
        ...list,
        { key, name: file.name, preview, progress: 0 },
      ]);
      const setProgress = (progress) =>
        setUploads((list) =>
          list.map((u) => (u.key === key ? { ...u, progress } : u)),
        );

      try {
        const photo = await uploadPhoto(file, setProgress);
        const { data } = await api.post(base, photo);
        setImages(data.images);
        warnIfSmall(file, photo);
        toast.success(t("photos.added"));
      } catch (err) {
        toast.error(`${file.name}: ${readError(err)}`);
      } finally {
        URL.revokeObjectURL(preview);
        setUploads((list) => list.filter((u) => u.key !== key));
      }
    }
  };

  const replaceFile = async (file) => {
    const image = replaceTarget.current;
    if (!file || !image) return;
    const problem = checkPhotoFile(file);
    if (problem) {
      toast.error(t(problem, { name: file.name, mb: MAX_FILE_MB }));
      return;
    }
    setBusy(true);
    const toastId = toast.loading(
      t("photos.uploading", { name: file.name, p: 0 }),
    );
    try {
      const photo = await uploadPhoto(file, (p) =>
        toast.loading(t("photos.uploading", { name: file.name, p }), {
          id: toastId,
        }),
      );
      const { data } = await api.patch(`${base}/${image.id}`, photo);
      setImages(data.images);
      warnIfSmall(file, photo);
      toast.success(t("photos.replaced"), { id: toastId });
    } catch (err) {
      toast.error(readError(err), { id: toastId });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (image) => {
    if (!window.confirm(t("photos.deleteConfirm"))) return;
    setBusy(true);
    try {
      const { data } = await api.delete(`${base}/${image.id}`);
      setImages(data.images);
      toast.success(t("photos.deleted"));
    } catch (err) {
      toast.error(readError(err));
    } finally {
      setBusy(false);
    }
  };

  // Moves a photo to a new position and saves the order
  const move = async (from, to) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setBusy(true);
    try {
      const { data } = await api.put(`${base}/order`, {
        ids: next.map((img) => img.id),
      });
      setImages(data.images);
      toast.success(t("photos.orderSaved"));
    } catch (err) {
      toast.error(readError(err));
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (room > 0) addFiles(e.dataTransfer.files);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold">
          {t("photos.title")}{" "}
          <span className="text-sm font-normal text-gray-500">
            ({images.length + uploads.length} / {MAX_PHOTOS})
          </span>
        </h2>
        <p className="text-xs text-gray-500">
          {t("photos.hint", { mb: MAX_FILE_MB })}
        </p>
      </div>

      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {images.map((img, index) => (
          <div
            key={img.id}
            className={`group relative aspect-4/5 overflow-hidden rounded-lg border bg-gray-100 ${
              index === 0
                ? "border-accent ring-2 ring-accent/30"
                : "border-gray-200"
            }`}
          >
            <img
              src={cld(img.url, { width: 400 })}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            {index === 0 && (
              <span className="absolute left-2 top-2 rounded bg-accent px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                {t("photos.cover")}
              </span>
            )}

            {/* Actions: always visible on phones, on hover for laptops */}
            <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1 transition lg:opacity-0 lg:group-hover:opacity-100">
              <div className="flex gap-1">
                <button
                  type="button"
                  className={iconBtn}
                  disabled={busy || index === 0}
                  onClick={() => move(index, index - 1)}
                  title={t("photos.moveLeft")}
                  aria-label={t("photos.moveLeft")}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className={iconBtn}
                  disabled={busy || index === images.length - 1}
                  onClick={() => move(index, index + 1)}
                  title={t("photos.moveRight")}
                  aria-label={t("photos.moveRight")}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="flex gap-1">
                {index !== 0 && (
                  <button
                    type="button"
                    className={iconBtn}
                    disabled={busy}
                    onClick={() => move(index, 0)}
                    title={t("photos.makeCover")}
                    aria-label={t("photos.makeCover")}
                  >
                    <Star size={15} />
                  </button>
                )}
                <button
                  type="button"
                  className={iconBtn}
                  disabled={busy}
                  onClick={() => {
                    replaceTarget.current = img;
                    replaceInput.current?.click();
                  }}
                  title={t("photos.replace")}
                  aria-label={t("photos.replace")}
                >
                  <RefreshCw size={15} />
                </button>
                <button
                  type="button"
                  className={`${iconBtn} hover:text-red-600`}
                  disabled={busy}
                  onClick={() => remove(img)}
                  title={t("photos.delete")}
                  aria-label={t("photos.delete")}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Photos being uploaded */}
        {uploads.map((u) => (
          <div
            key={u.key}
            className="relative aspect-4/5 overflow-hidden rounded-lg border border-gray-200 bg-gray-100"
          >
            <img
              src={u.preview}
              alt=""
              className="h-full w-full object-cover opacity-50"
            />
            <div className="absolute inset-x-2 bottom-2 space-y-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/70">
                <div
                  className="h-full bg-ink transition-all"
                  style={{ width: `${u.progress}%` }}
                />
              </div>
              <p className="truncate text-center text-[11px] font-semibold">
                {u.progress}%
              </p>
            </div>
          </div>
        ))}

        {/* Add button (also a drop zone) */}
        {room > 0 && (
          <button
            type="button"
            onClick={() => addInput.current?.click()}
            className={`flex aspect-4/5 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-3 text-center text-sm transition ${
              dragging
                ? "border-accent bg-accent/5 text-accent"
                : "border-gray-300 text-gray-500 hover:border-ink hover:text-ink"
            }`}
          >
            <ImagePlus size={28} />
            <span className="font-semibold">{t("photos.add")}</span>
            <span className="hidden text-xs lg:block">{t("photos.drop")}</span>
          </button>
        )}
      </div>

      {images.length === 0 && uploads.length === 0 && (
        <p className="text-sm text-gray-500">{t("photos.empty")}</p>
      )}

      <input
        ref={addInput}
        type="file"
        accept={ACCEPT_PHOTOS}
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={replaceInput}
        type="file"
        accept={ACCEPT_PHOTOS}
        hidden
        onChange={(e) => {
          replaceFile(e.target.files[0]);
          e.target.value = "";
        }}
      />
    </Card>
  );
}
