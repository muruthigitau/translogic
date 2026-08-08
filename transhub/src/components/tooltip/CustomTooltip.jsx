import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";

const CustomTooltip = ({
  children,
  content,
  isCollapsed,
  forceShow = false,
}) => {
  if (!content) return <>{children}</>;

  if (!isCollapsed && !forceShow) return <>{children}</>;

  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.top + rect.height / 2 + window.scrollY,
        left: rect.right + 12 + window.scrollX,
      });
    }
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition, true);
    }
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isVisible]);

  return (
    <div
      ref={triggerRef}
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      className="relative flex items-center justify-center"
    >
      {children}

      {isVisible &&
        ReactDOM.createPortal(
          <div
            style={{
              position: "absolute",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform: "translateY(-50%)",
            }}
            className="pointer-events-none z-[99999] bg-150 bg-x-25 leading-pro bg-gradient-to-br from-purple-700 to-pink-500 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-white shadow-lg animate-[fadeIn_0.15s_ease-out]"
          >
            {content}
            <div className="absolute right-full top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-purple-700 rotate-45 -mr-[5px]" />
          </div>,
          document.body,
        )}
    </div>
  );
};

export default CustomTooltip;
