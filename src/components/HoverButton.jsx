import React from 'react';
import { useIconHover } from '@animateicons/react';

export default function HoverButton({
  icon: Icon,
  iconSize = 16,
  iconStyle,
  iconClassName,
  children,
  onClick,
  onMouseEnter,
  onMouseLeave,
  ...rest
}) {
  const { ref, triggerProps } = useIconHover();

  return (
    <button
      {...rest}
      onClick={(e) => {
        triggerProps.onClick?.(e);
        onClick?.(e);
      }}
      onMouseEnter={(e) => {
        triggerProps.onMouseEnter?.(e);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        triggerProps.onMouseLeave?.(e);
        onMouseLeave?.(e);
      }}
    >
      {Icon && (
        <Icon
          ref={ref}
          size={iconSize}
          style={iconStyle}
          className={iconClassName}
        />
      )}
      {children}
    </button>
  );
}
