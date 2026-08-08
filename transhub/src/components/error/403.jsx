import { Link } from "react-router-dom";
export default function Custom403() {
  return (
    <div className="flex flex-col items-center w-full py-20">
      <h2 className="text-3xl font-semibold mb-4 text-red-600">
        Forbidden Error
      </h2>
      <p className="mb-6 text-lg">
        You don&apos;t have permission to access this resource.
      </p>

      {/* Confirmation Buttons */}
      <div className="flex justify-center space-x-4">
        {/* Link to Home using Next.js Link */}
        <div className="">
          <Link to="/">
            <div className="text-fuchsia-500 hover:underline text-lg font-semibold">
              Go back to Home
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
