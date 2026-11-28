
import { Link } from "react-router-dom";

export default function NotFound() {
    return (
        <section className="py-16 text-center">
            <h1 className="text-5xl font-bold text-slate-100">
                404
            </h1>

            <p className="mt-3 text-slate-400">
                Sorry, this page could not be found.
            </p>

            <Link
                to="/"
                className="mt-5 inline-block text-blue-400 hover:underline"
            >
                Return to Dashboard
            </Link>
        </section>
    );
}
