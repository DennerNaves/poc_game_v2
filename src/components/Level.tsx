import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  CuboidCollider,
  RapierRigidBody,
  RigidBody,
} from "@react-three/rapier";
import { useFrame } from "@react-three/fiber";
import { Float, Text, useGLTF } from "@react-three/drei";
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
const treeBarkMaterial = new THREE.MeshStandardMaterial({ color: "#5A321B", roughness: 0.95 });
const treeLeafMaterials = [
  new THREE.MeshStandardMaterial({ color: "#1D6F3A", roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: "#277B38", roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: "#155B2E", roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: "#246837", roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: "#0F552D", roughness: 0.95 }),
];
const logMaterial = new THREE.MeshStandardMaterial({ color: "#75401F", roughness: 0.9 });
const logEndMaterial = new THREE.MeshStandardMaterial({ color: "#B8753E", roughness: 0.9 });
const importedRockMaterials = [
  new THREE.MeshStandardMaterial({ color: "#746B58", roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: "#5E6557", roughness: 0.95 }),
];
const canopyGeometry = new THREE.IcosahedronGeometry(1, 2);
const shrubGeometry = new THREE.DodecahedronGeometry(1, 1);
const meadowGeometry = new THREE.PlaneGeometry(1, 1);
const forestStoneGeometry = new THREE.DodecahedronGeometry(1, 0);
const fallenLogRadius = 0.2;
const groundRockHeight = 0.95;
const groundRockHitbox = { halfWidth: 0.43, halfHeight: groundRockHeight / 2 };
const meadowMaterials = [
  new THREE.MeshStandardMaterial({ color: "#5CBD4F", roughness: 1, side: THREE.DoubleSide }),
  new THREE.MeshStandardMaterial({ color: "#6AC85B", roughness: 1, side: THREE.DoubleSide }),
  new THREE.MeshStandardMaterial({ color: "#4EAD47", roughness: 1, side: THREE.DoubleSide }),
];
const forestStoneMaterials = [
  new THREE.MeshStandardMaterial({ color: "#69735D", flatShading: true, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: "#7B7861", flatShading: true, roughness: 1 }),
];


const treeAssets = [
  "./models/CommonTree_1.glb?v=2",
  "./models/CommonTree_3.glb?v=2",
  "./models/CommonTree_5.glb?v=2",
  "./models/Pine_2.glb?v=2",
  "./models/Pine_5.glb?v=2",
];

function ForestTree({ position, scale = 1, variant = 0 }: { position: Vec3; scale?: number; variant?: number }) {
  const modelIndex = variant % treeAssets.length;
  const gltf = useGLTF(treeAssets[modelIndex]);
  const tree = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const leafMaterial = treeLeafMaterials[modelIndex];

  useEffect(() => {
    tree.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const colorize = (source: THREE.Material) =>
        /tree_bark|bark|trunk|wood|stem|branch/i.test(source.name)
          ? treeBarkMaterial
          : leafMaterial;
      object.material = Array.isArray(object.material)
        ? object.material.map(colorize)
        : colorize(object.material);
      object.castShadow = false;
      object.receiveShadow = false;
    });
  }, [leafMaterial, tree]);

  return <primitive object={tree} position={position} scale={scale} rotation={[0, modelIndex * 0.7, 0]} />;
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

function ForestDetails({ position, variant }: { position: Vec3; variant: number }) {
  const meadowSize = 0.18 + (variant % 4) * 0.035;
  const stoneScale = 0.055 + (variant % 3) * 0.025;
  return (
    <group position={position}>
      {/* A few low details break up the otherwise flat lawn without changing the runner path. */}
      <mesh
        geometry={meadowGeometry}
        material={meadowMaterials[variant % meadowMaterials.length]}
        position={[-0.13, 0.012, 0.04]}
        rotation={[-Math.PI / 2, 0.25 * variant, 0]}
        scale={[meadowSize * 1.5, meadowSize, 1]}
      />
      <mesh
        geometry={meadowGeometry}
        material={meadowMaterials[(variant + 1) % meadowMaterials.length]}
        position={[0.12, 0.014, -0.07]}
        rotation={[-Math.PI / 2, -0.35 * variant, 0]}
        scale={[meadowSize, meadowSize * 0.75, 1]}
      />
      {variant % 2 === 0 && (
        <mesh
          geometry={forestStoneGeometry}
          material={forestStoneMaterials[variant % forestStoneMaterials.length]}
          position={[0.25, stoneScale * 0.65, 0.12]}
          scale={[stoneScale * 1.3, stoneScale, stoneScale]}
          rotation={[0.12, variant, 0.08]}
        />
      )}
    </group>
  );
}

function TreeBoundary({ length }: { length: number }) {
  // Multiple staggered rows keep the horizon and the sides of the camera full at every point in the run.
  // The track spans four units per block while tree rows are 1.62 units apart.
  // Include a generous buffer after the goal so the final approach stays forested too.
  const treeCount = Math.ceil(length * 2.5) + 24;
  return (
    <>
      {Array.from({ length: treeCount }, (_, index) => {
        const z = 3 - index * 1.62;
        const scale = 0.2 + ((index * 17) % 5) * 0.016;
        const alternate = index % 2 === 0 ? 1 : -1;
        return (
          <React.Fragment key={index}>
            <ForestTree position={[-2.45, 0, z]} scale={scale} variant={index} />
            <ForestTree position={[2.45, 0, z - 0.35]} scale={scale * 1.06} variant={index + 1} />
            <ForestTree position={[-3.18, 0, z - 0.64]} scale={scale * 0.92} variant={index + 2} />
            <ForestTree position={[3.2, 0, z + 0.24]} scale={scale * 0.98} variant={index + 3} />
            <ForestTree position={[-4.15, 0, z - 0.15]} scale={scale * 1.25} variant={index + 4} />
            <ForestTree position={[4.12, 0, z - 0.82]} scale={scale * 1.2} variant={index + 5} />
            <ForestTree position={[alternate * 5.1, 0, z - 0.4]} scale={scale * 1.48} variant={index + 6} />
            <Underbrush position={[-2.16, 0, z - 0.36]} variant={index} />
            <Underbrush position={[2.16, 0, z + 0.22]} variant={index + 1} />
            <Underbrush position={[-3.62, 0, z + 0.28]} variant={index + 2} />
            <Underbrush position={[3.6, 0, z - 0.46]} variant={index + 3} />
            <ForestDetails position={[-2.62, 0, z - 0.95]} variant={index} />
            <ForestDetails position={[2.64, 0, z - 0.72]} variant={index + 3} />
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
        scale={[12, 0.2, 4 * length]}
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

function FallenLogHitbox({ startZ, progress }: { startZ: number; progress: React.MutableRefObject<number> }) {
  const body = useRef<RapierRigidBody | null>(null);

  useFrame(() => {
    body.current?.setTranslation({ x: 0, y: fallenLogRadius, z: startZ + progress.current }, true);
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[0, fallenLogRadius, startZ]} friction={1} userData={{ hazard: true }}>
      <CuboidCollider args={[1.95, fallenLogRadius, fallenLogRadius]} sensor />
    </RigidBody>
  );
}

function FallenLogVisual({ startZ }: { startZ: number }) {
  return (
    <group position={[0, fallenLogRadius, startZ]}>
      <mesh material={logMaterial} rotation-z={Math.PI / 2} castShadow receiveShadow>
        <cylinderGeometry args={[fallenLogRadius, 0.24, 3.9, 10]} />
      </mesh>
      <mesh material={logEndMaterial} position={[-1.956, 0, 0]} rotation-y={-Math.PI / 2} castShadow>
        <circleGeometry args={[fallenLogRadius + 0.002, 10]} />
      </mesh>
      <mesh material={logEndMaterial} position={[1.956, 0, 0]} rotation-y={Math.PI / 2} castShadow>
        <circleGeometry args={[fallenLogRadius + 0.002, 10]} />
      </mesh>
    </group>
  );
}

function GroundRockHitbox({ startZ, laneX, progress }: { startZ: number; laneX: number; progress: React.MutableRefObject<number> }) {
  const body = useRef<RapierRigidBody | null>(null);

  useFrame(() => {
    const distance = progress.current;
    body.current?.setTranslation({ x: laneX, y: groundRockHitbox.halfHeight, z: startZ + distance }, true);
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[laneX, groundRockHitbox.halfHeight, startZ]} friction={1} userData={{ hazard: true }}>
      <CuboidCollider args={[groundRockHitbox.halfWidth, groundRockHitbox.halfHeight, groundRockHitbox.halfWidth]} sensor />
    </RigidBody>
  );
}

function ForestRockModel({ asset, scale, rotation, material }: { asset: string; scale: Vec3; rotation: number; material: THREE.Material }) {
  const gltf = useGLTF(asset);
  const model = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  useEffect(() => {
    model.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.material = material;
        object.castShadow = false;
        object.receiveShadow = false;
      }
    });
  }, [material, model]);

  return <primitive object={model} scale={scale} rotation={[0, rotation, 0]} />;
}

function GroundRockVisual({ startZ, laneX, variant }: { startZ: number; laneX: number; variant: number }) {
  const model = variant % 2;
  const assets = ["./models/Rock_Medium_1.glb", "./models/Rock_Medium_2.glb"];
  const scales: Vec3[] = [
    [0.3, 0.36, 0.32],
    [0.31, 0.4, 0.38],
  ];
  return (
    <group position={[laneX, 0, startZ]}>
      <ForestRockModel
        asset={assets[model]}
        scale={scales[model]}
        rotation={variant % 3 === 0 ? -0.18 : 0.18}
        material={importedRockMaterials[model]}
      />
    </group>
  );
}

useGLTF.preload("./models/Rock_Medium_1.glb");
useGLTF.preload("./models/Rock_Medium_2.glb");
treeAssets.forEach((asset) => useGLTF.preload(asset));

function createChallenges(count: number, seed: number) {
    // A small seeded generator lets every run be different while keeping one coherent layout per run.
    let value = Math.floor(seed * 2_147_483_647) || 1;
    const random = () => {
      value = (value * 16_807) % 2_147_483_647;
      return (value - 1) / 2_147_483_646;
    };
    const challengeCount = Math.max(12, Math.floor(count / 3));
    const firstZ = -16;
    const lastZ = -(count * 4 - 10);
    let previousKind: "log" | "rocks" = "rocks";
    let previousSafeLane = -1;

  return Array.from({ length: challengeCount }, (_, index) => {
      const ratio = challengeCount === 1 ? 0 : index / (challengeCount - 1);
      const startZ = firstZ + (lastZ - firstZ) * ratio;
      // A log is guaranteed roughly every three challenges, with a few extra
      // variations between them. Never place two in a row so every jump has
      // room to be read and performed.
      const scheduledLog = index % 3 === 1;
      const bonusLog = random() < 0.24;
      if (previousKind !== "log" && (scheduledLog || bonusLog)) {
        previousKind = "log";
        return { kind: "log" as const, startZ };
      }

      let safeLane = Math.floor(random() * RUNNER_LANES.length);
      if (safeLane === previousSafeLane) safeLane = (safeLane + 1 + Math.floor(random() * 2)) % RUNNER_LANES.length;
      previousSafeLane = safeLane;
      previousKind = "rocks";
      // Every rock challenge blocks two of the three lanes, forcing a meaningful lane choice.
      return {
        kind: "rocks" as const,
        startZ,
        lanes: [...RUNNER_LANES.keys()].filter((lane) => lane !== safeLane),
      };
  });
}

function RunnerHazards({ challenges, progress }: { challenges: any[]; progress: React.MutableRefObject<number> }) {
  return (
    <>
      {challenges.map((challenge, index) =>
        challenge.kind === "log" ? (
          <FallenLogHitbox key={`log-hitbox-${index}`} startZ={challenge.startZ} progress={progress} />
        ) : (
          challenge.lanes.map((lane) => (
            <GroundRockHitbox key={`rock-hitbox-${index}-${lane}`} startZ={challenge.startZ} laneX={RUNNER_LANES[lane]} progress={progress} />
          ))
        ),
      )}
    </>
  );
}

function RunnerObstacleVisuals({ challenges, progress }: { challenges: any[]; progress: React.MutableRefObject<number> }) {
  return (
    <>
      {challenges.map((challenge, index) =>
        challenge.kind === "log" ? (
          <FallenLogVisual key={`log-visual-${index}`} startZ={challenge.startZ} />
        ) : (
          challenge.lanes.map((lane) => (
            <GroundRockVisual key={`rock-visual-${index}-${lane}`} startZ={challenge.startZ} laneX={RUNNER_LANES[lane]} variant={index + lane} />
          ))
        ),
      )}
    </>
  );
}

export const Level = ({
  count = 5,
  seed = 0,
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
  const challenges = useMemo(() => createChallenges(count, seed), [count, seed]);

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

    // Ease from the base speed to 2x across the whole phase. The smoothstep
    // curve avoids a noticeable acceleration step at the beginning or end.
    const completion = THREE.MathUtils.clamp(progress.current / finishDistance, 0, 1);
    const easedCompletion = completion * completion * (3 - 2 * completion);
    const currentSpeed = RUNNER_SPEED * (1 + easedCompletion);
    progress.current += currentSpeed * delta;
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
      <RunnerHazards challenges={challenges} progress={progress} />
      <group ref={world}>
        <BlockStart position={[0, 0, 0]} />
        <BlockEnd position={[0, 0, -(count + 1) * 4]} />
        <Bounds length={count + 2} />
        <RunnerObstacleVisuals challenges={challenges} progress={progress} />
      </group>
    </>
  );
};
