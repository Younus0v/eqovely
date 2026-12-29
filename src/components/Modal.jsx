import { useEffect, useRef } from 'react';

/**
 * Accessible native <dialog> modal wrapper.
 * Uses showModal() for native top-layer rendering, inert background, focus return,
 * Esc dismissal, closedby="any" light-dismiss, and a pointer-coordinate fallback
 * for browsers without HTMLDialogElement.prototype.closedBy (e.g., Safari).
 */
export default function Modal({
  open = true,
  onClose,
  labelledBy,
  ariaLabel,
  closedBy = 'any',
  className = 'w-full max-w-lg',
  children,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (onClose) onClose();
    };

    const handleCancel = (e) => {
      if (closedBy === 'none') {
        e.preventDefault();
      }
    };

    // Fallback light-dismiss for browsers without native closedby support
    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e) => {
      if (closedBy === 'any') pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (closedBy === 'any' && pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    if (!supportsClosedBy && closedBy === 'any') {
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      if (!supportsClosedBy && closedBy === 'any') {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [onClose, closedBy]);

  return (
    <dialog
      ref={dialogRef}
      closedby={closedBy}
      aria-labelledby={labelledBy}
      aria-label={!labelledBy ? ariaLabel : undefined}
      className={className}
    >
      {children}
    </dialog>
  );
}
