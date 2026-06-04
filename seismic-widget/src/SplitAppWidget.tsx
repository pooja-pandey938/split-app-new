import React, { useEffect, useRef } from "react";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "split-app": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}

export const SplitAppWidget: React.FC = () => {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/x_split/split-app-bundle.css";
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = "/x_split/split-app-bundle.js";
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.head.removeChild(link);
      document.body.removeChild(script);
    };
  }, []);

  return React.createElement("split-app", { ref } as React.HTMLAttributes<HTMLElement>);
};

export default SplitAppWidget;
