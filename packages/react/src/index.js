import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import PropTypes from "prop-types";
import { clamp } from "@clampy-js/clampy";
import * as elementResizeDetectorMaker_ from "element-resize-detector";

const elementResizeDetectorMaker =
  elementResizeDetectorMaker_.default || elementResizeDetectorMaker_;

function Clampy({ children, clampSize, truncationChar, splitOnChars, search, reportDidClamp, onDidClamp, ...rest }) {
  const [opacity, setOpacity] = useState(0);
  const containerRef = useRef(null);
  const originalHTMLRef = useRef(null);
  const onDidClampRef = useRef(onDidClamp);

  useLayoutEffect(() => {
    onDidClampRef.current = onDidClamp;
  }, [onDidClamp]);

  // Clampy mutates the element. Keep the React-rendered HTML so a resize can
  // re-clamp the complete content instead of trying to clamp an already-cut
  // string.
  useLayoutEffect(() => {
    if (containerRef.current) {
      originalHTMLRef.current = containerRef.current.innerHTML;
    }
  }, [children]);

  const truncate = useCallback(() => {
    const options = {
      clamp: clampSize,
      truncationChar,
      splitOnChars,
      // Clampy will try to use native clamp if available in the browser
      // however this can leads to unexpected results so we need to explicitely
      // disable it.
      useNativeClamp: false
    };
    if (search !== undefined) options.search = search;
    if (reportDidClamp === true) options.reportDidClamp = true;

    if (containerRef.current) {
      if (originalHTMLRef.current !== null) {
        containerRef.current.innerHTML = originalHTMLRef.current;
      }
      setOpacity(0);
      const result = clamp(containerRef.current, options);
      setOpacity(1);
      if (reportDidClamp === true) onDidClampRef.current?.(result.didClamp);
    }
  }, [clampSize, splitOnChars, truncationChar, search, reportDidClamp]);

  const onResize = useCallback(() => {
    truncate();
  }, [truncate]);

  useEffect(() => {
    truncate();

    const resizeDetector = elementResizeDetectorMaker({ strategy: "scroll" });
    resizeDetector.listenTo(containerRef.current, () => {
      truncate();
    });

    window.addEventListener("resize", onResize);

    return () => {
      //   cleanup
      // eslint-disable-next-line react-hooks/exhaustive-deps
      if (containerRef.current) {
        resizeDetector.removeAllListeners(containerRef.current);
      }
      window.removeEventListener("resize", onResize);
    };
  }, [onResize, truncate]);

  return React.createElement(
    "div",
    { ...rest, ref: containerRef, style: { ...rest.style, opacity: opacity } },
    children
  );
}

Clampy.propTypes = {
  children: PropTypes.node,
  clampSize: PropTypes.string,
  truncationChar: PropTypes.string,
  splitOnChars: PropTypes.array,
  search: PropTypes.oneOf(["linear", "binary"]),
  reportDidClamp: PropTypes.bool,
  onDidClamp: PropTypes.func
};

Clampy.defaultProps = {
  clampSize: "auto", // Default clamp size based on available height
  truncationChar: "…",
  splitOnChars: ['.', '-', '–', '—', ' '],
  // truncationHTML: ''
};

export default Clampy;
