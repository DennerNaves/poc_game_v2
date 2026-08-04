import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DirectionalLight } from "three";

export default function Lights() {
  const light = useRef<DirectionalLight | null>(null);

  useFrame((state) => {
    light.current.position.z = state.camera.position.z + 1 - 4;
    light.current.target.position.z = state.camera.position.z - 4;

    light.current.target.updateMatrixWorld();
  });
  return (
    <>
      <directionalLight
        ref={light}
        position={[4, 4, 1]}
        intensity={4.5}
      />
      <ambientLight intensity={1.5} />
    </>
  );
}
