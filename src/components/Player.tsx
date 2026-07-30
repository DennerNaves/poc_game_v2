import React, { useEffect, useRef, useState } from "react";
import { CapsuleCollider, RapierRigidBody, RigidBody, useRapier } from "@react-three/rapier";
import { useFrame, useLoader } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import * as THREE from "three";
import useGame from "../stores/useGame.jsx";

type Facing = "down" | "up" | "left" | "right";

const SPRITES = {
  idle: {
    down: "/assets/images/mainCharacter/topdown/idle/farmer_idle_down.png",
    up: "/assets/images/mainCharacter/topdown/idle/farmer_idle_up.png",
    left: "/assets/images/mainCharacter/topdown/idle/farmer_idle_left.png",
    right: "/assets/images/mainCharacter/topdown/idle/farmer_idle_right.png",
  },
  walk: {
    down: "/assets/images/mainCharacter/topdown/walk/farmer_walk_down.png",
    up: "/assets/images/mainCharacter/topdown/walk/farmer_walk_up.png",
    left: "/assets/images/mainCharacter/topdown/walk/farmer_walk_left.png",
    right: "/assets/images/mainCharacter/topdown/walk/farmer_walk_right.png",
  },
} as const;

const WALK_FRAMES: Record<Facing, number> = { down: 6, up: 6, left: 4, right: 4 };
// The corridor walls are 1.5 units high. Keep every character frame at half that height.
const CHARACTER_HEIGHT = 0.75;
const FRAME_ASPECT: Record<Facing, number> = {
  down: 727 / (7662 / 6),
  up: 384 / (5556 / 6),
  left: 727 / (5096 / 4),
  right: 727 / (5096 / 4),
};
// The back-facing source frames have slightly different transparent padding.
const VERTICAL_ART_OFFSET: Record<Facing, number> = { down: 0, up: -0.07, left: 0, right: 0 };

function CharacterSprite({ facing, moving, sliding }: { facing: Facing; moving: boolean; sliding: boolean }) {
  const sprite = useRef<THREE.Sprite>(null);
  const frameTimer = useRef(0);
  const frame = useRef(0);
  const urls = [
    SPRITES.idle.down, SPRITES.idle.up, SPRITES.idle.left, SPRITES.idle.right,
    SPRITES.walk.down, SPRITES.walk.up, SPRITES.walk.left, SPRITES.walk.right,
  ];
  const textures = useLoader(THREE.TextureLoader, urls);
  const directionIndex = { down: 0, up: 1, left: 2, right: 3 }[facing];
  const texture = textures[directionIndex + (moving ? 4 : 0)];

  useEffect(() => {
    textures.forEach((item) => {
      item.colorSpace = THREE.SRGBColorSpace;
      item.wrapS = THREE.ClampToEdgeWrapping;
      item.wrapT = THREE.RepeatWrapping;
      item.magFilter = THREE.NearestFilter;
      item.minFilter = THREE.NearestFilter;
      item.needsUpdate = true;
    });
  }, [textures]);

  useFrame((_, delta) => {
    const frames = moving ? WALK_FRAMES[facing] : 1;
    frameTimer.current += delta;
    if (frameTimer.current >= 1 / 7) {
      frameTimer.current = 0;
      frame.current = (frame.current + 1) % frames;
    }

    texture.repeat.set(1, 1 / frames);
    texture.offset.set(0, 1 - (frame.current + 1) / frames);

    if (!sprite.current) return;
    // Frame aspect can differ by direction, but displayed height must never change.
    const height = CHARACTER_HEIGHT;
    sprite.current.scale.set(FRAME_ASPECT[facing] * height, height, 1);
    // The RigidBody origin is at the character's feet, so the image never intersects the floor.
    // Art has a soft shadow below the shoes; keep it visibly above the physical floor.
    sprite.current.position.y = height / 2 + 0.18 + VERTICAL_ART_OFFSET[facing];
    const material = sprite.current.material as THREE.SpriteMaterial;
    if (material.map !== texture) {
      material.map = texture;
      material.needsUpdate = true;
      frame.current = 0;
    }
  });

  return <sprite ref={sprite} castShadow><spriteMaterial transparent alphaTest={0.1} /></sprite>;
}

const Player = () => {
  const body = useRef<RapierRigidBody | null>(null);
  const [subscribeKeys, getKeys] = useKeyboardControls();
  const { rapier, world } = useRapier();
  const [facing, setFacing] = useState<Facing>("down");
  const [moving, setMoving] = useState(false);
  const [sliding, setSliding] = useState(false);
  const slideTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [smoothedCameraPosition, setSmoothedCameraPosition] = useState(() => new THREE.Vector3(0, 1.25, 3.1));
  const [smoothedCameraTarget, setSmoothedCameraTarget] = useState(() => new THREE.Vector3(0, 0.25, 0));

  const start = useGame((state) => state.start);
  const end = useGame((state) => state.end);
  const restart = useGame((state) => state.restart);
  const blocksCount = useGame((state) => state.blocksCount);

  const jump = () => {
    if (!body.current || sliding) return;
    const origin = body.current.translation();
    origin.y += 0.12;
    const hit = world.castRay(new rapier.Ray(origin, { x: 0, y: -1, z: 0 }), 10, true);
    if (hit && hit.timeOfImpact < 0.25) body.current.applyImpulse({ x: 0, y: 0.75, z: 0 }, true);
  };

  const slide = () => {
    if (sliding || !body.current) return;
    setSliding(true);
    if (slideTimeout.current) clearTimeout(slideTimeout.current);
    slideTimeout.current = setTimeout(() => setSliding(false), 550);
  };

  const reset = () => {
    if (!body.current) return;
    body.current.setTranslation({ x: 0, y: 0.05, z: 0 }, true);
    body.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
    setSliding(false);
    setSmoothedCameraPosition(new THREE.Vector3(0, 1.25, 3.1));
    setSmoothedCameraTarget(new THREE.Vector3(0, 0.25, 0));
  };

  useEffect(() => {
    const unsubscribeReset = useGame.subscribe((state) => state.phase, (value) => {
      if (value === "ready" || value === "home") reset();
    });
    const unsubscribeJump = subscribeKeys((state) => state.jump, (value) => value && jump());
    const unsubscribeSlide = subscribeKeys((state) => state.slide, (value) => value && slide());
    const unsubscribeAny = subscribeKeys(() => start());

    return () => {
      unsubscribeReset();
      unsubscribeJump();
      unsubscribeSlide();
      unsubscribeAny();
      if (slideTimeout.current) clearTimeout(slideTimeout.current);
    };
  }, [subscribeKeys, start, world, rapier, sliding]);

  useFrame((state, delta) => {
    if (!body.current) return;
    const { forward, backward, leftward, rightward } = getKeys();
    let horizontalX = (rightward ? 1 : 0) - (leftward ? 1 : 0);
    let horizontalZ = (backward ? 1 : 0) - (forward ? 1 : 0);
    const inputLength = Math.hypot(horizontalX, horizontalZ);
    if (inputLength > 0) {
      horizontalX /= inputLength;
      horizontalZ /= inputLength;
    }

    // A character controller uses an intentional horizontal velocity instead of the rolling-ball impulse.
    const currentVelocity = body.current.linvel();
    const moveSpeed = sliding ? 1.8 : 3.2;
    body.current.setLinvel(
      { x: horizontalX * moveSpeed, y: currentVelocity.y, z: horizontalZ * moveSpeed },
      true,
    );

    const isMoving = inputLength > 0;
    if (isMoving !== moving) setMoving(isMoving);
    if (rightward) setFacing("right");
    else if (leftward) setFacing("left");
    else if (forward) setFacing("up");
    else if (backward) setFacing("down");

    const bodyPosition = body.current.translation();
    // Follow the course progression and jumps, while X remains centered on the track.
    const cameraPosition = new THREE.Vector3(0, 1.2, bodyPosition.z + 3.1);
    const cameraTarget = new THREE.Vector3(0, 0.4, bodyPosition.z - 0.7);
    smoothedCameraPosition.lerp(cameraPosition, 5 * delta);
    smoothedCameraTarget.lerp(cameraTarget, 5 * delta);
    state.camera.position.copy(smoothedCameraPosition);
    state.camera.lookAt(smoothedCameraTarget);

    if (bodyPosition.z < -(blocksCount * 4 + 2)) end();
    if (bodyPosition.y < -4) restart();
  });

  return (
    <RigidBody
      ref={body}
      canSleep={false}
      colliders={false}
      enabledRotations={[false, false, false]}
      restitution={0}
      friction={1}
      linearDamping={4}
      angularDamping={1}
      position={[0, 0.05, 0]}
    >
      {/* Capsule collider: a standing character, unlike the ball used in the original game. */}
      <CapsuleCollider
        key={sliding ? "sliding" : "standing"}
        args={sliding ? [0.18, 0.22] : [0.36, 0.22]}
        position={[0, sliding ? 0.4 : 0.58, 0]}
      />
      <CharacterSprite facing={facing} moving={moving} sliding={sliding} />
    </RigidBody>
  );
};

export default Player;
