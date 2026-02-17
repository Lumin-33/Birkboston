"use client";
import dynamic from "next/dynamic";

const LuxuryShowroom3D = dynamic(() => import("./LuxuryShowroom3D"), {
  ssr: false,
  loading: () => <div style={{ height: 400, background: "#222" }} />,
});

export default LuxuryShowroom3D;
