import {
  cloneElement,
  type AriaAttributes,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";

// Kit base da marca: as quatro pecas que montam todas as telas, com as classes
// do guia (`captures/yogue-se-brand.html`, secao "Componentes") definidas em
// `globals.css` (AD-041). Se faltar uma variacao, derive destas - nao de um
// framework.

type ButtonVariant = "prim" | "sec" | "pes" | "txt";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  small?: boolean;
};

export function Button({
  variant = "prim",
  small = false,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = ["btn", `btn-${variant}`, small ? "peq" : "", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button {...props} className={classes} type={type}>
      {children}
    </button>
  );
}

type FieldControlProps = Pick<
  AriaAttributes,
  "aria-describedby" | "aria-invalid"
> & {
  id?: string;
};

export function Field({
  label,
  id,
  help,
  error,
  children,
}: {
  label: string;
  id: string;
  help?: string;
  error?: string;
  children: ReactElement<FieldControlProps>;
}) {
  const message = error ?? help;
  const messageId = `${id}-message`;
  const describedBy = [children.props["aria-describedby"], messageId]
    .filter(Boolean)
    .join(" ");

  const control = cloneElement(children, {
    id,
    "aria-describedby": describedBy,
    ...(error ? { "aria-invalid": "true" as const } : {}),
  });

  return (
    <div className={error ? "campo erro" : "campo"}>
      <label htmlFor={id}>{label}</label>
      {control}
      {message ? (
        <span
          className="ajuda"
          id={messageId}
          {...(error ? { role: "alert" as const } : {})}
        >
          {message}
        </span>
      ) : null}
    </div>
  );
}

type ChipVariant = "pes" | "cl" | "erro";

export function Chip({
  variant,
  children,
}: {
  variant?: ChipVariant;
  children: ReactNode;
}) {
  return (
    <span className={variant ? `chip ${variant}` : "chip"}>{children}</span>
  );
}

export function Toast({ children }: { children: ReactNode }) {
  return (
    <span className="toast" role="status">
      {children}
    </span>
  );
}
