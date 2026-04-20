import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  id: string;
  name: string;
}

interface CategoryBreadcrumbProps {
  items: BreadcrumbItem[];
}

export default function CategoryBreadcrumb({ items }: CategoryBreadcrumbProps) {
  return (
    <nav className="flex items-center gap-1 text-sm text-gray-500 flex-wrap">
      <Link href="/" className="flex items-center gap-1 hover:text-gray-900 transition-colors">
        <Home size={14} />
      </Link>
      {items.map((item, index) => (
        <span key={item.id} className="flex items-center gap-1">
          <ChevronRight size={14} className="text-gray-300" />
          {index === items.length - 1 ? (
            <span className="font-medium text-gray-900">{item.name}</span>
          ) : (
            <Link
              href={`/categories/${item.id}`}
              className="hover:text-gray-900 transition-colors"
            >
              {item.name}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
