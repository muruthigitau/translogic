import Loading from "@/components/account/Loading";
import PrimaryButton from "@/components/common/buttons/Primary";
import DocForm from "@/components/new/DocForm";
import useKeySave from "@/hooks/useKeySave";
import { useFrappePostCall } from "frappe-react-sdk";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

const NewDoc = ({ config, initialData }) => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const formRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setLoading] = useState(false);

  const { call: createDoc } = useFrappePostCall("frappe.client.insert");

  useEffect(() => {
    if (initialData && initialData.id) {
      setIsEditing(true);
    }
  }, [initialData]);

  const handleSubmit = async (formData) => {
    try {
      setLoading(true);

      const response = await createDoc({
        doc: {
          doctype: slug,
          ...formData,
        },
      });

      if (response?.message) {
        const documentname = response.message.name;
        const currentPath = location.pathname.replace("/new", "");
        navigate(`${currentPath}/${documentname}`);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClick = () => {
    if (formRef.current) {
      formRef.current.submit();
    }
  };

  useKeySave(handleSaveClick);

  return (
    <div className="mx-4 -mt-28">
      {isLoading && <Loading />}
      <div
        className="relative flex items-center p-0 mt-6 overflow-hidden bg-center bg-cover min-h-32 rounded-2xl"
        style={{
          backgroundImage: `url('/img/curved-images/curved0.jpg')`,
          backgroundPositionY: "50%",
        }}
      >
        <span className="absolute inset-y-0 w-full h-full bg-center bg-cover bg-gradient-to-tl from-purple-700 to-pink-500 opacity-60"></span>
      </div>

      <div className="relative flex flex-col flex-auto min-w-0 p-4 mx-6 -mt-12 overflow-hidden break-words border-0 shadow-blur rounded-2xl bg-white/80 bg-clip-border backdrop-blur-2xl backdrop-saturate-200">
        <div className="flex flex-wrap -mx-3">
          <div className="flex-none w-auto max-w-full px-3">
            <div className="text-base ease-soft-in-out h-8.5 w-8.5 relative inline-flex items-center justify-center rounded-xl text-white transition-all duration-200">
              <img
                src="/img/favicon.png"
                alt="profile_image"
                className="w-full shadow-soft-sm rounded-xl"
              />
            </div>
          </div>
          <div className="flex-none w-auto max-w-full px-3 my-auto">
            <div className="h-full">
              <h5 className="mb-1"> New {config.name}</h5>
            </div>
          </div>
          <div className="w-fit max-w-full px-3 mx-auto mt-4 sm:my-auto sm:mr-0">
            <button type="button" onClick={handleSaveClick}>
              <PrimaryButton text={"Save"} />
            </button>
          </div>
        </div>
      </div>

      <DocForm
        ref={formRef}
        config={config}
        initialData={initialData}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default NewDoc;
