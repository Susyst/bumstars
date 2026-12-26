type Child = Node | string | number | undefined | false;
type Props = { [name: string]: unknown; style?: Partial<CSSStyleDeclaration> & Record<`--${string}`, string> };

/** Makes an element: el("button.big", { onclick }, "Play"). */
export function el<K extends keyof HTMLElementTagNameMap = "div">(what: K | `${K}.${string}` | `.${string}`, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = what.split(".");
  const made = document.createElement(tag || "div");
  made.className = classes.join(" ");
  const { style, ...rest } = props;
  Object.assign(made, rest);
  for (const [name, value] of Object.entries(style ?? {})) name.startsWith("--") ? made.style.setProperty(name, String(value)) : ((made.style as unknown as Record<string, string>)[name] = String(value));
  if (children.length > 0) put(made, ...children);
  return made as HTMLElementTagNameMap[K];
}

/** Replaces everything inside an element. */
export function put(into: HTMLElement, ...children: Child[]): void {
  into.replaceChildren(...children.filter((child) => child !== undefined && child !== false).map((child) => (child instanceof Node ? child : document.createTextNode(String(child)))));
}

/** Sets text only when it changed, because browsers lay out the page again each time. */
export function write(into: HTMLElement, text: string): void {
  if (into.textContent !== text) into.textContent = text;
}
