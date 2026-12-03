import Loading from "@/components/account/Loading";
import { useNavbar } from "@/contexts/NavbarContext";
import useLoadingOffloadingKeyEvents from "@/hooks/useLoadingOffloadingKeyEvents";
import { getFromDB } from "@/utils/indexedDB";
import { toTitleCase } from "@/utils/textConvert";
import {
  faChevronDown,
  faPaperPlane,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ButtonGroup from "../buttons/ButtonGroup";
import PrimaryButton from "../buttons/Primary";

const DocHeader = ({
  title,
  link = "#",
  subtitle,
  tabs,
  handleTabClick,
  selectedTab,
  isEditing,
  handleSaveClick,
  actions = [],
  buttons = [],
  config,
  data,
  docstatus = 0,
  isSubmittable = false,
  handleSubmit,
  handleCancel,
  handleAmend,
  // Workflow props
  hasWorkflow = false,
  workflowTransitions = [],
  currentWorkflowState = null,
  isTransitioning = false,
  onWorkflowAction,
}) => {
  const [workflowDropdownOpen, setWorkflowDropdownOpen] = useState(false);
  const workflowDropdownRef = useRef(null);
  const componentRef = useRef();
  const { dashboardText } = useNavbar();
  const [perms, setPerms] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { slug, id } = useParams();

  const [canEdit, setCanEdit] = useState(false);
  const [canDelete, setCanDelete] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const perm = await getFromDB("permissions");
      setPerms(perm);
    };
    checkAuth();
  }, [navigate]);

  useEffect(() => {
    if (perms != null && perms === "all") {
      setCanEdit(true);
      setCanDelete(true);
    } else if (perms != null) {
      const permission = `${dashboardText?.toLowerCase()}_change`;
      setCanEdit(perms?.includes(permission));
      setCanDelete(perms?.includes(`${dashboardText?.toLowerCase()}_delete`));
    }
  }, [perms, dashboardText]);

  useLoadingOffloadingKeyEvents("Loading", () => {});

  // Close workflow dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        workflowDropdownRef.current &&
        !workflowDropdownRef.current.contains(event.target)
      ) {
        setWorkflowDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getStatusLabel = () => {
    if (docstatus === 0) return "Draft";
    if (docstatus === 1) return "Submitted";
    if (docstatus === 2) return "Cancelled";
    return "";
  };

  const getStatusColor = () => {
    if (docstatus === 0) return "bg-yellow-100 text-yellow-800";
    if (docstatus === 1) return "bg-green-100 text-green-800";
    if (docstatus === 2) return "bg-red-100 text-red-800";
    return "";
  };

  const renderMainAction = () => {
    // Always show Save/Update button when editing, even with workflow
    if (isEditing && handleSaveClick) {
      return (
        <button type="button" onClick={handleSaveClick}>
          <PrimaryButton
            text="Save"
            className="flex items-center justify-center p-1"
          />
        </button>
      );
    }

    // When workflow is active, hide submit/cancel/amend buttons
    // (workflow actions are shown via the Actions dropdown instead)
    if (hasWorkflow) return null;

    if (!isSubmittable) return null;

    if (docstatus === 0) {
      if (!isEditing && handleSubmit) {
        return (
          <button type="button" onClick={handleSubmit}>
            <PrimaryButton
              text="Submit"
              className="flex items-center justify-center p-1"
            />
          </button>
        );
      }
      return null;
    }

    if (docstatus === 1) {
      if (!isEditing) {
        return (
          <div className="flex space-x-2">
            {handleCancel && (
              <button type="button" onClick={handleCancel}>
                <PrimaryButton
                  text="Cancel"
                  className="flex items-center justify-center p-1 "
                />
              </button>
            )}
          </div>
        );
      }
      return null;
    }

    if (docstatus === 2) {
      if (handleAmend) {
        return (
          <button type="button" onClick={handleAmend}>
            <PrimaryButton
              text="Amend"
              className="flex items-center justify-center p-1"
            />
          </button>
        );
      }
      return null;
    }

    return null;
  };

  return (
    <>
      {isLoading && <Loading />}
      <div
        className="relative hidden items-center mx-4 mt-4 md:mt-0 p-0 bg-center bg-cover min-h-14 rounded-2xl md:flex"
        style={{
          backgroundImage: `url('/img/curved-images/curved0.jpg')`,
          backgroundPositionY: "50%",
        }}
      >
        <span className="absolute inset-y-0 w-full h-full bg-center bg-cover bg-gradient-to-tl from-purple-700 to-pink-500 opacity-60 rounded-xl"></span>
      </div>
      <div
        style={{
          zIndex: 2,
        }}
        className="relative mx-3 mt-2 flex min-w-0 flex-auto flex-col break-words rounded-xl border-0 bg-white bg-clip-border px-3 py-1 shadow-blur backdrop-blur-2xl backdrop-saturate-200 md:-mt-10 md:mx-6 md:rounded-2xl md:px-4"
      >
        <div className="flex flex-wrap -mx-3 min-h-12 justify-between">
          <div className="flex-none w-auto max-w-full px-3 my-auto">
            <div className="h-full flex items-center gap-3">
              <Link to={link}>
                <h5 className="mb-1 hidden text-gray-900 font-bold md:block">
                  {toTitleCase(title)}
                </h5>
              </Link>
              {data?.workflow_state && (
                <>
                  <span className="text-xs text-slate-400 font-medium ml-2">
                    Status:
                  </span>
                  <div className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                    {data.workflow_state}
                  </div>
                </>
              )}
              {!hasWorkflow && isSubmittable && (
                <>
                  <span className="text-xs text-slate-400 font-medium ml-2">
                    Status:
                  </span>
                  <div
                    className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor()}`}
                  >
                    {getStatusLabel()}
                  </div>
                </>
              )}
              <p className="mb-0 font-semibold leading-normal text-sm">
                {subtitle}
              </p>
            </div>
          </div>
          <div className="px-2 md:px-3 flex flex-wrap items-center justify-end w-fit">
            <div className="relative right-0 flex flex-wrap items-center justify-end w-full">
              <ul className="relative flex flex-wrap p-1 list-none bg-transparent">
                {tabs?.map((tab) => (
                  <li
                    key={tab.name}
                    className="z-30 flex-auto text-center cursor-pointer"
                  >
                    <a
                      onClick={() => handleTabClick(tab.name)}
                      className={`z-30 block w-full px-4 py-1 mb-0 transition-all border-0 rounded-lg ease-soft-in-out ${
                        selectedTab === tab.name
                          ? "bg-white text-slate-700"
                          : "bg-inherit text-slate-700"
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={tab.icon}
                        className="text-slate-700"
                      />
                      <span className="ml-1">{tab.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <div className="flex w-full min-w-0 items-center gap-2 md:flex-wrap md:justify-end">
                <ButtonGroup buttons={buttons} />
                {/* Workflow Actions Dropdown - uses same submit button styling */}
                {hasWorkflow &&
                  !isEditing &&
                  workflowTransitions.length > 0 && (
                    <div className="relative" ref={workflowDropdownRef}>
                      <button
                        type="button"
                        onClick={() =>
                          setWorkflowDropdownOpen(!workflowDropdownOpen)
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-tl from-purple-700 to-pink-500 px-3 py-2 !text-xs font-bold uppercase leading-normal text-white shadow-md transition-all hover:opacity-90 hover:shadow-lg sm:px-4"
                        disabled={isTransitioning}
                      >
                        {isTransitioning ? (
                          <FontAwesomeIcon
                            icon={faSpinner}
                            className="animate-spin h-4 w-4"
                          />
                        ) : (
                          <FontAwesomeIcon
                            icon={faPaperPlane}
                            className="h-4 w-4"
                          />
                        )}
                        <span className="hidden sm:inline">Actions</span>
                        <FontAwesomeIcon
                          icon={faChevronDown}
                          className="h-3 w-3"
                        />
                      </button>
                      {workflowDropdownOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                          {workflowTransitions.map((t) => (
                            <button
                              key={t.name || t.action}
                              onClick={() => {
                                setWorkflowDropdownOpen(false);
                                onWorkflowAction?.(t.action);
                              }}
                              className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                                t.action.toLowerCase().includes("cancel") ||
                                t.action.toLowerCase().includes("reject")
                                  ? "text-red-600 hover:text-red-700"
                                  : "text-gray-700"
                              }`}
                              disabled={isTransitioning}
                            >
                              {t.action}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                {renderMainAction()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default DocHeader;
