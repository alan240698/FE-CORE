import { forwardRef } from "react";
import type React from "react";

// Ported from the Archetype Group Design System mockup (/home/luong/new-intranet-mockup,
// 2026-12-01) - the one utility that gives Box/Typography/Avatar/Button their `as` prop
// (render a different HTML element/component while keeping the atom's own props typed
// and autocompleted).

export type AsProp<C extends React.ElementType> = {
  as?: C;
};

export type PropsToOmit<C extends React.ElementType, P> = keyof (AsProp<C> & P);

export type PolymorphicComponentProp<
  C extends React.ElementType,
  Props = object,
> = React.PropsWithChildren<Props & AsProp<C>> &
  Omit<React.ComponentPropsWithoutRef<C>, PropsToOmit<C, Props>>;

export type PolymorphicRef<C extends React.ElementType> = React.ComponentPropsWithRef<C>["ref"];

export type PolymorphicComponentPropWithRef<
  C extends React.ElementType,
  Props = object,
> = PolymorphicComponentProp<C, Props> & { ref?: PolymorphicRef<C> };

/** The public type of a polymorphic atom: own props stay checked and the element props follow `as`. */
export type PolymorphicComponent<DefaultElement extends React.ElementType, OwnProps> = {
  <C extends React.ElementType = DefaultElement>(
    props: PolymorphicComponentPropWithRef<C, OwnProps>,
  ): React.ReactElement | null;
  displayName?: string;
};

export type PolymorphicRender<DefaultElement extends React.ElementType, OwnProps> = <
  C extends React.ElementType = DefaultElement,
>(
  props: PolymorphicComponentProp<C, OwnProps>,
  ref: PolymorphicRef<C>,
) => React.ReactElement | null;

/**
 * The one place that gives a polymorphic atom its public type. `React.forwardRef`
 * erases the generic `as` parameter and with it the own props, so the result is cast
 * to the call signature that keeps them.
 */
export function forwardPolymorphicRef<
  DefaultElement extends React.ElementType,
  OwnProps,
  Component = PolymorphicComponent<DefaultElement, OwnProps>,
>(render: PolymorphicRender<DefaultElement, OwnProps>): Component {
  // Safe: the cast only widens the type of the same function forwardRef wraps; the
  // render function receives exactly the props and ref that the call signature
  // promises.
  return forwardRef(
    render as unknown as React.ForwardRefRenderFunction<unknown, object>,
  ) as unknown as Component;
}
