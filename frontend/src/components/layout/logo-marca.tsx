/** Marca oficial FlowGE: usa WebP com fallback PNG. */

export function LogoMarca({
  className = '',
  alt = 'FlowGE Engenharia Civil',
}: {
  className?: string
  alt?: string
}) {
  return (
    <picture>
      <source srcSet="/logo-flowge.webp" type="image/webp" />
      <img
        src="/logo-flowge.png"
        alt={alt}
        width={600}
        height={308}
        className={className}
        decoding="async"
      />
    </picture>
  )
}
