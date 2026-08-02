import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  BallCollider,
  CuboidCollider,
  RapierRigidBody,
  RigidBody,
} from "@react-three/rapier";
import { useFrame } from "@react-three/fiber";
import { Float, Text } from "@react-three/drei";
import { Crown } from "../assets/Crown";
import useGame from "../stores/useGame.jsx";
import { RUNNER_LANES, RUNNER_SPEED } from "../constants/runner.js";

type Vec3 = [number, number, number];

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

const floor1Material = new THREE.MeshStandardMaterial({ color: "#02DB07" });
const floor2Material = new THREE.MeshStandardMaterial({ color: "#00A100" });
const grassMaterial = new THREE.MeshStandardMaterial({ color: "#4FBE47", roughness: 0.95 });
const obstacleMaterial = new THREE.MeshStandardMaterial({ color: "#CA0C2E" });
const trunkMaterial = new THREE.MeshStandardMaterial({ color: "#6B3D20" });
const foliageMaterials = [
  new THREE.MeshStandardMaterial({ color: "#1D6F3A", flatShading: true }),
  new THREE.MeshStandardMaterial({ color: "#287D3D", flatShading: true }),
  new THREE.MeshStandardMaterial({ color: "#155C31", flatShading: true }),
];
const shrubMaterial = new THREE.MeshStandardMaterial({ color: "#368B42", flatShading: true });
const logMaterial = new THREE.MeshStandardMaterial({ color: "#75401F", roughness: 0.9 });
const logEndMaterial = new THREE.MeshStandardMaterial({ color: "#B8753E", roughness: 0.9 });
const rockMaterial = new THREE.MeshStandardMaterial({ color: "#74786F", roughness: 0.82, metalness: 0.02 });
const rockMarkMaterial = new THREE.MeshStandardMaterial({ color: "#555A53", roughness: 0.95 });
const canopyGeometry = new THREE.IcosahedronGeometry(1, 2);
const shrubGeometry = new THREE.DodecahedronGeometry(1, 1);
const rollingRockRadius = 0.58;
const rollingRockGeometry = new THREE.SphereGeometry(rollingRockRadius, 32, 20);
const rockMarkGeometry = new THREE.CircleGeometry(0.1, 16);

function Tree({ position, scale = 1, variant = 0 }: { position: Vec3; scale?: number; variant?: number }) {
  const foliageMaterial = foliageMaterials[variant % foliageMaterials.length];
  return (
    <group position={position} scale={scale}>
      <mesh material={trunkMaterial} position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.84, 8]} />
      </mesh>
      <mesh geometry={canopyGeometry} material={foliageMaterial} position={[0, 1.22, 0]} scale={[0.62, 0.68, 0.62]} castShadow>
      </mesh>
      <mesh geometry={canopyGeometry} material={foliageMaterial} position={[-0.33, 1.12, 0.04]} scale={[0.46, 0.5, 0.46]} castShadow>
      </mesh>
      <mesh geometry={canopyGeometry} material={foliageMaterial} position={[0.33, 1.13, -0.02]} scale={[0.48, 0.52, 0.48]} castShadow>
      </mesh>
      <mesh geometry={canopyGeometry} material={foliageMaterial} position={[0.02, 1.65, 0]} scale={[0.43, 0.5, 0.43]} castShadow>
      </mesh>
    </group>
  );
}

function Underbrush({ position, variant }: { position: Vec3; variant: number }) {
  const size = 0.25 + (variant % 3) * 0.04;
  return (
    <group position={position}>
      <mesh geometry={shrubGeometry} material={shrubMaterial} position={[-0.2, size * 0.65, 0]} scale={[size * 1.3, size, size]} castShadow />
      <mesh geometry={shrubGeometry} material={shrubMaterial} position={[0.05, size * 0.72, -0.08]} scale={[size * 1.5, size * 1.15, size * 1.1]} castShadow />
      <mesh geometry={shrubGeometry} material={shrubMaterial} position={[0.25, size * 0.6, 0.1]} scale={[size, size * 0.85, size]} castShadow />
    </group>
  );
}

function TreeBoundary({ length }: { length: number }) {
  const treeCount = length * 5 + 8;
  return (
    <>
      {Array.from({ length: treeCount }, (_, index) => {
        const z = 2 - index * 0.9;
        const scale = 0.88 + ((index * 17) % 4) * 0.08;
        return (
          <React.Fragment key={index}>
            <Tree position={[-2.42, 0, z]} scale={scale} variant={index} />
            <Tree position={[2.42, 0, z - 0.28]} scale={scale * 1.04} variant={index + 1} />
            <Tree position={[-3.12, 0, z - 0.38]} scale={scale * 1.08} variant={index + 2} />
            <Tree position={[3.12, 0, z + 0.18]} scale={scale * 0.96} variant={index + 3} />
            <Underbrush position={[-2.23, 0, z - 0.42]} variant={index} />
            <Underbrush position={[2.23, 0, z + 0.2]} variant={index + 1} />
          </React.Fragment>
        );
      })}
    </>
  );
}

export function BlockStart({ position = [0, 0, 0] }: { position?: Vec3 }) {
  return (
    <group position={position}>
      <Float floatIntensity={0.5} rotationIntensity={0.5}>
        <Text
          font={"./Nougat ExtraBlack.ttf"}
          scale={0.0}
          maxWidth={0.25}
          lineHeight={0.75}
          textAlign={"right"}
          position={[0.35, 0.65, 0]}
          rotation-y={-0.25}
          outlineWidth={0.02}
          outlineColor="#000000"
          outlineOpacity={1}
          outlineBlur={0}
          fillOpacity={1}
        >
          PA
          <meshBasicMaterial toneMapped={false} />
        </Text>
        <Text
          font={"./Nougat ExtraBlack.ttf"}
          scale={0}
          maxWidth={0.25}
          lineHeight={0.75}
          textAlign={"left"}
          position={[1.3, 0.65, 0]}
          color="#E6311F"
          outlineWidth={0.02}
          outlineColor="#000000"
          outlineOpacity={1}
          outlineBlur={0}
          fillOpacity={1}
        >
          REDIS
          <meshBasicMaterial toneMapped={false} />
        </Text>
      </Float>
      <mesh
        geometry={boxGeometry}
        material={floor1Material}
        position={[0, -0.1, 0]}
        scale={[4, 0.2, 4]}
        receiveShadow
      />
    </group>
  );
}

export function BlockEnd({ position = [0, 0, 0] }: { position?: Vec3 }) {
  /*const hamburger = useGLTF("./hamburger.glb");
  // console.log(hamburger);

  hamburger.scene.children.forEach((mesh) => {
    mesh.castShadow = false;
  });*/
  const crown = useRef<RapierRigidBody | null>(null);
  const [speed, setSpeed] = useState(
    () => (Math.random() + 0.2) * (Math.random() < 0.5 ? -1 : 1),
  );

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    const rotation = new THREE.Quaternion();
    rotation.setFromEuler(new THREE.Euler(0, time * speed, 0));
    // console.log(rotation);

    crown.current.setNextKinematicRotation(rotation);
  });

  return (
    <group position={position}>
      <Text
        font={"./Nougat ExtraBlack.ttf"}
        scale={1}
        position={[0, 2.25, 2]}
        color="white"
        fillOpacity={0.7}
      >
        CHEGADA
        <meshBasicMaterial toneMapped={false} />
      </Text>
      <mesh
        geometry={boxGeometry}
        material={floor1Material}
        position={[0, 0, 0]}
        scale={[4, 0.2, 4]}
        receiveShadow
      />
      <RigidBody
        ref={crown}
        type={"kinematicPosition"}
        colliders={"trimesh"}
        position={[0, 0.25, 0]}
        restitution={0.2}
        friction={0}
      >
        {/*<primitive object={hamburger.scene} scale={0.2} />*/}
        <Crown scale={0.6} />
      </RigidBody>
    </group>
  );
}

export function BlockSpinner({ position = [0, 0, 0] }: { position?: Vec3 }) {
  const obstacle = useRef<RapierRigidBody | null>(null);
  const [speed, setSpeed] = useState(
    () => (Math.random() + 0.2) * (Math.random() < 0.5 ? -1 : 1),
  );

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    const rotation = new THREE.Quaternion();
    rotation.setFromEuler(new THREE.Euler(0, time * speed, 0));
    // console.log(rotation);

    obstacle.current.setNextKinematicRotation(rotation);
  });
  return (
    <group position={position}>
      <mesh
        geometry={boxGeometry}
        material={floor2Material}
        position={[0, -0.1, 0]}
        scale={[4, 0.2, 4]}
        receiveShadow
      />
      <RigidBody
        ref={obstacle}
        type={"kinematicPosition"}
        position={[0, 0.3, 0]}
        restitution={0.2}
        friction={0}
      >
        <mesh
          geometry={boxGeometry}
          material={obstacleMaterial}
          scale={[3.5, 0.3, 0.3]}
          castShadow
          receiveShadow
        />
      </RigidBody>
    </group>
  );
}
export function BlockLimbo({ position = [0, 0, 0] }: { position?: Vec3 }) {
  const obstacle = useRef<RapierRigidBody | null>(null);
  const [timeOffset, setTimeOffset] = useState(
    () => Math.random() * Math.PI * 2,
  );

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    const y = Math.sin(time + timeOffset) + 1.15;

    obstacle.current.setNextKinematicTranslation({
      x: position[0],
      y: position[1] + y,
      z: position[2],
    });
  });
  return (
    <group position={position}>
      <mesh
        geometry={boxGeometry}
        material={floor2Material}
        position={[0, -0.1, 0]}
        scale={[4, 0.2, 4]}
        receiveShadow
      />
      <RigidBody
        ref={obstacle}
        type={"kinematicPosition"}
        position={[0, 0.3, 0]}
        restitution={0.2}
        friction={0}
      >
        <mesh
          geometry={boxGeometry}
          material={obstacleMaterial}
          scale={[3.5, 0.3, 0.3]}
          castShadow
          receiveShadow
        />
      </RigidBody>
    </group>
  );
}

export function BlockAxe({ position = [0, 0, 0] }: { position?: Vec3 }) {
  const obstacle = useRef<RapierRigidBody | null>(null);
  const [timeOffset, setTimeOffset] = useState(
    () => Math.random() * Math.PI * 2,
  );

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    const x = Math.sin(time + timeOffset) * 1.25;

    obstacle.current.setNextKinematicTranslation({
      x: position[0] + x,
      y: position[1] + 0.75,
      z: position[2],
    });
  });
  return (
    <group position={position}>
      <mesh
        geometry={boxGeometry}
        material={floor2Material}
        position={[0, -0.1, 0]}
        scale={[4, 0.2, 4]}
        receiveShadow
      />
      <RigidBody
        ref={obstacle}
        type={"kinematicPosition"}
        position={[0, 0.3, 0]}
        restitution={0.2}
        friction={0}
      >
        <mesh
          geometry={boxGeometry}
          material={obstacleMaterial}
          scale={[1.5, 1.5, 0.3]}
          castShadow
          receiveShadow
        />
      </RigidBody>
    </group>
  );
}

function Bounds({ length = 1 }) {
  return (
    <>
      <mesh
        geometry={boxGeometry}
        material={grassMaterial}
        scale={[4, 0.2, 4 * length]}
        position={[0, -0.1, -(length * 2) + 2]}
        receiveShadow
      />
      <TreeBoundary length={length} />
    </>
  );
}

function RunnerTrackPhysics({ length }: { length: number }) {
  return (
    <RigidBody type="fixed" restitution={0.2} friction={0}>
      <CuboidCollider args={[0.15, 0.75, 2 * length]} position={[2.15, 0.75, -(length * 2) + 2]} />
      <CuboidCollider args={[0.15, 0.75, 2 * length]} position={[-2.15, 0.75, -(length * 2) + 2]} />
      <CuboidCollider args={[2, 0.1, 2 * length]} position={[0, -0.1, -(length * 2) + 2]} friction={1} />
    </RigidBody>
  );
}

function FallenLog({ startZ, progress }: { startZ: number; progress: React.MutableRefObject<number> }) {
  const body = useRef<RapierRigidBody | null>(null);

  useFrame(() => {
    body.current?.setNextKinematicTranslation({ x: 0, y: 0.28, z: startZ + progress.current });
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[0, 0.28, startZ]} friction={1} userData={{ hazard: true }}>
      <CuboidCollider args={[1.95, 0.28, 0.28]} sensor />
      <mesh material={logMaterial} rotation-z={Math.PI / 2} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.34, 3.9, 10]} />
      </mesh>
      <mesh material={logEndMaterial} position={[-1.956, 0, 0]} rotation-y={-Math.PI / 2} castShadow>
        <circleGeometry args={[0.282, 10]} />
      </mesh>
      <mesh material={logEndMaterial} position={[1.956, 0, 0]} rotation-y={Math.PI / 2} castShadow>
        <circleGeometry args={[0.282, 10]} />
      </mesh>
    </RigidBody>
  );
}

function RollingRock({ startZ, laneX, progress }: { startZ: number; laneX: number; progress: React.MutableRefObject<number> }) {
  const body = useRef<RapierRigidBody | null>(null);
  const rock = useRef<THREE.Group>(null);

  useFrame(() => {
    const distance = progress.current;
    body.current?.setNextKinematicTranslation({ x: laneX, y: rollingRockRadius, z: startZ + distance });
    if (rock.current) rock.current.rotation.x = -distance / rollingRockRadius;
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[laneX, rollingRockRadius, startZ]} friction={1} userData={{ hazard: true }}>
      <BallCollider args={[rollingRockRadius]} sensor />
      <group ref={rock}>
        <mesh geometry={rollingRockGeometry} material={rockMaterial} castShadow receiveShadow />
        <mesh geometry={rockMarkGeometry} material={rockMarkMaterial} position={[0.11, 0.15, rollingRockRadius + 0.003]} />
        <mesh geometry={rockMarkGeometry} material={rockMarkMaterial} position={[-0.16, -0.2, rollingRockRadius + 0.003]} scale={0.65} />
      </group>
    </RigidBody>
  );
}

function RunnerObstacles({ progress }: { progress: React.MutableRefObject<number> }) {
  return (
    <>
      <FallenLog startZ={-17} progress={progress} />
      <RollingRock startZ={-34} laneX={RUNNER_LANES[0]} progress={progress} />
      <RollingRock startZ={-34} laneX={RUNNER_LANES[2]} progress={progress} />
      <FallenLog startZ={-53} progress={progress} />
      <RollingRock startZ={-71} laneX={RUNNER_LANES[0]} progress={progress} />
      <RollingRock startZ={-71} laneX={RUNNER_LANES[1]} progress={progress} />
    </>
  );
}

export const Level = ({
  count = 5,
}) => {
  const world = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const phase = useGame((state) => state.phase);
  const runId = useGame((state) => state.runId);
  const end = useGame((state) => state.end);
  const setProgress = useGame((state) => state.setProgress);
  const setTrackLength = useGame((state) => state.setTrackLength);
  const finishDistance = count * 4 + 2;
  const lastPublishedProgress = useRef(-1);

  useEffect(() => {
    setTrackLength(finishDistance);
  }, [finishDistance, setTrackLength]);

  useEffect(() => {
    if (phase === "home" || phase === "ready") {
      progress.current = 0;
      lastPublishedProgress.current = 0;
      setProgress(0);
      if (world.current) world.current.position.z = 0;
    }
  }, [phase]);

  useEffect(() => {
    if (runId === 0) return;
    progress.current = 0;
    lastPublishedProgress.current = 0;
    setProgress(0);
    if (world.current) world.current.position.z = 0;
  }, [runId, setProgress]);

  useFrame((_, delta) => {
    if (!world.current || phase !== "playing") return;

    progress.current += RUNNER_SPEED * delta;
    world.current.position.z = progress.current;
    if (progress.current - lastPublishedProgress.current >= 0.2) {
      lastPublishedProgress.current = progress.current;
      setProgress(progress.current);
    }
    if (progress.current >= finishDistance) {
      setProgress(finishDistance);
      end();
    }
  });

  return (
    <>
      <RunnerTrackPhysics length={count + 2} />
      <RunnerObstacles progress={progress} />
      <group ref={world}>
        <BlockStart position={[0, 0, 0]} />
        <BlockEnd position={[0, 0, -(count + 1) * 4]} />
        <Bounds length={count + 2} />
      </group>
    </>
  );
};
