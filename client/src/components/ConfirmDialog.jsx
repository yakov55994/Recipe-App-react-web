import { useEffect, useRef } from "react";

const ConfirmDialog = ({ title, confirmLabel, onConfirm, onCancel }) => {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl bg-white p-6 text-ink shadow-xl backdrop:bg-ink/60"
    >
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={onConfirm} className="btn btn-danger flex-1">
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-plain flex-1">
          ביטול
        </button>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
