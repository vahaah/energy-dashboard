import Link from "next/link";

export function NextClick({
  links,
}: {
  links: readonly { href: string; label: string; detail: string }[];
}) {
  return (
    <nav aria-label="Related pages" className="border-t border-gray-alpha-400 pt-6">
      <h2 className="text-heading-16 text-gray-1000">Related</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="block rounded-lg border border-gray-alpha-400 px-3 py-3 text-copy-14 hover:bg-gray-alpha-100"
            >
              <span className="text-gray-1000">{link.label}</span>
              <span className="mt-1 block text-gray-900">{link.detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
