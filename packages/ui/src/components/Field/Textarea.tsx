import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cx } from "../../utils";
import styles from "./Field.module.css";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, rows = 3, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cx(styles.control, styles.textarea, className)}
      {...rest}
    />
  );
});
