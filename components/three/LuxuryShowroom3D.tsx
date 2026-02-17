"use client";
// @ts-nocheck
/// <reference types="@react-three/fiber" />
import { Canvas, useFrame, ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import React, { useRef, useState } from "react";

// Local aliases to avoid JSX intrinsic element typing issues during type-checking
const Mesh = "mesh" as unknown as React.ElementType<any>;
const BoxGeometry = "boxGeometry" as unknown as React.ElementType<any>;
const MeshStandardMaterial = "meshStandardMaterial" as unknown as React.ElementType<any>;
const AmbientLight = "ambientLight" as unknown as React.ElementType<any>;
const SpotLight = "spotLight" as unknown as React.ElementType<any>;
const PointLight = "pointLight" as unknown as React.ElementType<any>;

function Box(props: ThreeElements["mesh"]) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const [hovered, setHover] = useState(false);
  const [active, setActive] = useState(false);
  useFrame((state, delta) => {
    if (meshRef.current) meshRef.current.rotation.x += delta;
  });
  return (
    <Mesh
      {...props}
      ref={meshRef}
      scale={active ? 1.5 : 1}
      onClick={() => setActive(!active)}
      onPointerOver={() => setHover(true)}
      onPointerOut={() => setHover(false)}
    >
      <BoxGeometry args={[1, 1, 1]} />
      <MeshStandardMaterial color={hovered ? "hotpink" : "orange"} />
    </Mesh>
  );
}

export default function LuxuryShowroom3D() {
  return (
    <Canvas style={{ width: "100%", height: "60vh", background: "#111" }}>
      <AmbientLight intensity={Math.PI / 2} />
      <SpotLight
        position={[10, 10, 10]}
        angle={0.15}
        penumbra={1}
        decay={0}
        intensity={Math.PI}
      />
      <PointLight
        position={[-10, -10, -10]}
        decay={0}
        intensity={Math.PI}
      />
      <Box position={[-1.2, 0, 0]} />
      <Box position={[1.2, 0, 0]} />
    </Canvas>
  );
}
