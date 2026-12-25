import { type ReactElement, type ReactNode, isValidElement } from "react";

export type TestElement = ReactElement<Record<string, unknown>>;

/** Every element a hook-free component returned, in reading order. Child components stay unrendered. */
export function flattenElements(node: ReactNode): TestElement[] {
  if (Array.isArray(node)) {
    return node.flatMap(flattenElements);
  }

  if (!isValidElement<Record<string, unknown>>(node)) {
    return [];
  }

  return [node, ...flattenElements(node.props.children as ReactNode)];
}
