import { ReactNode } from 'react';
import { Dialog } from '@mui/material';

export interface PopupDialogProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  ariaLabel: string;
  paperClassName?: string;
  backdropClassName?: string;
  onKeyDown?: (event: React.KeyboardEvent) => void;
}

export const PopupDialog = ({
  open,
  onClose,
  children,
  ariaLabel,
  paperClassName,
  backdropClassName,
  onKeyDown,
}: PopupDialogProps) => (
  <Dialog
    open={open}
    onClose={onClose}
    onKeyDown={onKeyDown}
    maxWidth={false}
    slotProps={{
      paper: { className: paperClassName, 'aria-label': ariaLabel },
      backdrop: { className: backdropClassName },
    }}
  >
    {children}
  </Dialog>
);

export default PopupDialog;
