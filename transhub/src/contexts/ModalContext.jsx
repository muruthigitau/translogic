import { createContext, useCallback, useContext, useRef, useState } from "react";

const ModalContext = createContext();

export const useModal = () => useContext(ModalContext);

const EMPTY_STATE = {
  isOpen: false,
  title: "",
  message: "",
  confirmText: "Confirm",
  cancelText: "Cancel",
  tone: "primary",
  hideCancel: false,
  confirmButtonStyles: "",
};

/**
 * Single app-wide dialog: confirmations (delete / submit / cancel) and simple
 * messages. Use `confirm()` / `showMessage()` for promise-based flows so no
 * component needs a native `window.confirm` or `window.alert`.
 */
export const ModalProvider = ({ children }) => {
  const [modalState, setModalState] = useState(EMPTY_STATE);
  const pending = useRef(null);

  const openModal = useCallback((options = {}) => {
    pending.current = {
      onConfirm: options.onConfirm ?? null,
      resolve: options.resolve ?? null,
    };
    setModalState({ ...EMPTY_STATE, ...options, isOpen: true });
  }, []);

  const finish = useCallback((accepted) => {
    const current = pending.current;
    pending.current = null;
    setModalState((state) => ({ ...state, isOpen: false }));
    if (accepted) current?.onConfirm?.();
    current?.resolve?.(accepted);
  }, []);

  const closeModal = useCallback(() => finish(false), [finish]);
  const acceptModal = useCallback(() => finish(true), [finish]);

  const confirm = useCallback(
    (options = {}) =>
      new Promise((resolve) => {
        openModal({ ...options, resolve });
      }),
    [openModal],
  );

  const showMessage = useCallback(
    (options = {}) =>
      confirm({ ...options, hideCancel: true, confirmText: options.confirmText || "OK" }),
    [confirm],
  );

  return (
    <ModalContext.Provider
      value={{ modalState, openModal, closeModal, acceptModal, confirm, showMessage }}
    >
      {children}
    </ModalContext.Provider>
  );
};
