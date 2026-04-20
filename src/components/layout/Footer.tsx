export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-3 px-6 mt-auto">
      <p className="text-xs text-center text-gray-500">
        &copy; {new Date().getFullYear()} Bellis Deluxe Hotel &mdash;{" "}
        <span className="font-medium text-gray-600">Berkay Mustafa Öcal tarafından tasarlanmıştır</span>
      </p>
    </footer>
  );
}
