import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const NavbarContext = createContext();

export const useNavbar = () => {
  return useContext(NavbarContext);
};

export const NavbarProvider = ({ children }) => {
  const [dashboardText, setDashboardText] = useState("Home");
  const [pagesText, setPagesText] = useState("Dashboard");
  const [textColor, setTextColor] = useState("text-gray-800");
  const [iconColor, setIconColor] = useState("text-purple-900");
  const [navLinks, setNavLinks] = useState([{ text: "Home", link: "/" }]);
  const [pageInfo, setPageInfo] = useState({ text: "Home", link: "/" });

  const updateDashboardText = useCallback((newText) => {
    setDashboardText(newText);
  }, []);

  const updatePagesText = useCallback((newText) => {
    setPagesText(newText);
  }, []);

  const updateTextColor = useCallback((newColor) => {
    setTextColor(newColor);
  }, []);

  const updateIconColor = useCallback((newColor) => {
    setIconColor(newColor);
  }, []);

  const updateNavLinks = useCallback((newLinks) => {
    setNavLinks(newLinks);
  }, []);

  const updatePageInfo = useCallback((newPageInfo) => {
    setPageInfo(newPageInfo);
  }, []);

  const contextValues = useMemo(
    () => ({
      dashboardText,
      updateDashboardText,
      pagesText,
      updatePagesText,
      textColor,
      updateTextColor,
      iconColor,
      updateIconColor,
      navLinks,
      updateNavLinks,
      pageInfo,
      updatePageInfo,
    }),
    [
      dashboardText,
      pagesText,
      textColor,
      iconColor,
      navLinks,
      pageInfo,
      updateDashboardText,
      updatePagesText,
      updateTextColor,
      updateIconColor,
      updateNavLinks,
      updatePageInfo,
    ],
  );

  return (
    <NavbarContext.Provider value={contextValues}>
      {children}
    </NavbarContext.Provider>
  );
};
