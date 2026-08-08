import { useData } from "@/contexts/DataContext"; // Ensure correct import path
import Loading from "../account/Loading";

const Loader = () => {
	const { loading } = useData(); // Extract `loading` from context

	return <>{loading && <Loading />}</>;
};

export default Loader;
