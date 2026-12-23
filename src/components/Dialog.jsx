import React, { useEffect, useRef } from 'react'

export default function Dialog({ open, onClose, labelledBy, className = '', children }) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return <dialog
    ref={dialogRef}
    className={`app-dialog ${className}`}
    aria-labelledby={labelledBy}
    onClose={() => onCloseRef.current?.()}
    onClick={(event) => { if (event.target === event.currentTarget) dialogRef.current?.close() }}
  >{children}</dialog>
}
