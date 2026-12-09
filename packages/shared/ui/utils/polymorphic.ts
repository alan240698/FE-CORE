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

/** Component props merged with the element's props; component props win on conflict. */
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

/** Public generic signature of a polymorphic component (keeps element props for `as`). */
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

/** React.forwardRef that keeps the generic `as` parameter (forwardRef erases it). */
export function forwardPolymorphicRef<DefaultElement extends React.ElementType, OwnProps>(
  render: PolymorphicRender<DefaultElement, OwnProps>,
): PolymorphicComponent<DefaultElement, OwnProps> {
  // forwardRef's types are not generic over the element: the generic render must be
  // widened to its plain signature, and the result narrowed back to the generic call
  // signature it really has at runtime. Neither type overlaps the other, hence `unknown`.
  return forwardRef(
    render as unknown as React.ForwardRefRenderFunction<unknown, object>,
  ) as unknown as PolymorphicComponent<DefaultElement, OwnProps>;
}
