/** Símbolo oficial FlowGE (torres + arco), em WebP com fallback PNG. */

export function LogoSimbolo({
  className = '',
  alt = '',
}: {
  className?: string
  alt?: string
}) {
  return (
    <picture>
      <source srcSet="/logo-simbolo.webp" type="image/webp" />
      <img
        src="/logo-simbolo.png"
        alt={alt}
        width={518}
        height={287}
        className={className}
        decoding="async"
      />
    </picture>
  )
}
