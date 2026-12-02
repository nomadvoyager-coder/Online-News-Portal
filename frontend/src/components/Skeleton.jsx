export function Skeleton({ variant = 'line', width, height, className = '' }) {
  const variantClass =
    variant === 'box'
      ? 'skeleton-box'
      : variant === 'title'
        ? 'skeleton-title'
        : 'skeleton-line';

  const style = {};
  if (width) style.width = width;
  if (height) style.height = height;

  return <div className={`skeleton ${variantClass} ${className}`.trim()} style={style} aria-hidden="true" />;
}
