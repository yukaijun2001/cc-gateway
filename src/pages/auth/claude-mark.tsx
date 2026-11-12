import claudeMarkUrl from '../../assets/claude-auth-logo.png';

export { claudeMarkUrl };

/** The Claude spark painted in the current text colour (the PNG is used as an alpha mask). */
export function ClaudeMark({ size, className = '' }: { size: number; className?: string }) {
  const mask = `url("${claudeMarkUrl}") center / contain no-repeat`;
  return <span className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size, background: 'currentColor', mask, WebkitMask: mask }} aria-hidden="true" />;
}
