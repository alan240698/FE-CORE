import { forwardRef } from "react";
import type React from "react";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

/** Adds the polymorphic `as` prop to a component. */
export type AsProp<C extends React.ElementType> = {
  as?: C;
};

/** Removes props owned by the component from the underlying element props. */
export type PropsToOmit<C extends React.ElementType, P> = keyof (AsProp<C> & P);

/**
 * Combines component-owned props with the props of the selected element.
 *
 * The component's own props take precedence over conflicting element props.
 */
export type PolymorphicComponentProp<
  C extends React.ElementType,
  Props = object,
> = React.PropsWithChildren<Props & AsProp<C>> &
  Omit<React.ComponentPropsWithoutRef<C>, PropsToOmit<C, Props>>;

/** Ref type corresponding to the selected element. */
export type PolymorphicRef<C extends React.ElementType> = React.ComponentPropsWithRef<C>["ref"];

/** Polymorphic component props including the corresponding ref. */
export type PolymorphicComponentPropWithRef<
  C extends React.ElementType,
  Props = object,
> = PolymorphicComponentProp<C, Props> & {
  ref?: PolymorphicRef<C>;
};

/**
 * Public generic signature of a polymorphic component.
 *
 * Preserves own props and element-specific props when using `as`.
 */
export type PolymorphicComponent<DefaultElement extends React.ElementType, OwnProps> = {
  <C extends React.ElementType = DefaultElement>(
    props: PolymorphicComponentPropWithRef<C, OwnProps>,
  ): React.ReactElement | null;

  displayName?: string;
};

/** Render function signature used by forwardPolymorphicRef. */
export type PolymorphicRender<DefaultElement extends React.ElementType, OwnProps> = <
  C extends React.ElementType = DefaultElement,
>(
  props: PolymorphicComponentProp<C, OwnProps>,
  ref: PolymorphicRef<C>,
) => React.ReactElement | null;

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/**
 * Wraps React.forwardRef while preserving the generic `as` prop.
 *
 * React.forwardRef normally erases the generic element parameter.
 * This helper restores the public polymorphic component signature.
 */
export function forwardPolymorphicRef<
  DefaultElement extends React.ElementType,
  OwnProps,
  Component = PolymorphicComponent<DefaultElement, OwnProps>,
>(render: PolymorphicRender<DefaultElement, OwnProps>): Component {
  return forwardRef(
    render as unknown as React.ForwardRefRenderFunction<unknown, object>,
  ) as unknown as Component;
}
