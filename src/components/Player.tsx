import React, { useEffect, useRef, useState } from "react";
import { CapsuleCollider, RapierRigidBody, RigidBody, useRapier } from "@react-three/rapier";
import { useFrame, useLoader } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import * as THREE from "three";
import useGame from "../stores/useGame.jsx";
import { RUNNER_INITIAL_LANE, RUNNER_LANES } from "../constants/runner.js";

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
// Runner anchor: closer to the camera so the character stays near the bottom of the screen.
const RUNNER_PLAYER_Z = 1.15;
const FRAME_ASPECT: Record<Facing, number> = {
  down: 727 / (7662 / 6),
  up: 384 / (5556 / 6),
  left: 727 / (5096 / 4),
  right: 727 / (5096 / 4),
};
// The back-facing source frames have slightly different transparent padding.
const VERTICAL_ART_OFFSET: Record<Facing, number> = { down: 0, up: -0.07, left: 0, right: 0 };

function CharacterSprite({ facing, moving, sliding, invulnerable }: { facing: Facing; moving: boolean; sliding: boolean; invulnerable: boolean }) {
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

  useFrame((state, delta) => {
    const frames = moving ? WALK_FRAMES[facing] : 1;
    frameTimer.current += delta;
    if (frameTimer.current >= 1 / 7) {
      frameTimer.current = 0;
      frame.current = (frame.current + 1) % frames;
    }

    texture.repeat.set(1, 1 / frames);
    texture.offset.set(0, 1 - (frame.current + 1) / frames);

    if (!sprite.current) return;
    sprite.current.visible = !invulnerable || Math.floor(state.clock.getElapsedTime() / 0.15) % 2 === 0;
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
  const [invulnerable, setInvulnerable] = useState(false);
  const slideTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const invulnerabilityTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInvulnerable = useRef(false);
  const laneIndex = useRef(RUNNER_INITIAL_LANE);
  const isAirborne = useRef(false);
  const [smoothedCameraPosition, setSmoothedCameraPosition] = useState(() => new THREE.Vector3(0, 1.25, 3.1));
  const [smoothedCameraTarget, setSmoothedCameraTarget] = useState(() => new THREE.Vector3(0, 0.95, -1.55));

  const start = useGame((state) => state.start);
  const restart = useGame((state) => state.restart);
  const phase = useGame((state) => state.phase);
  const hitPlayer = useGame((state) => state.hitPlayer);

  const jump = () => {
    if (!body.current || sliding || isAirborne.current) return;
    const origin = body.current.translation();
    origin.y += 0.12;
    const hit = world.castRay(new rapier.Ray(origin, { x: 0, y: -1, z: 0 }), 10, true, undefined, undefined, undefined, body.current);
    if (hit && hit.timeOfImpact < 0.25) {
      isAirborne.current = true;
      body.current.applyImpulse({ x: 0, y: 0.75, z: 0 }, true);
    }
  };

  const slide = () => {
    if (sliding || !body.current) return;
    setSliding(true);
    if (slideTimeout.current) clearTimeout(slideTimeout.current);
    slideTimeout.current = setTimeout(() => setSliding(false), 550);
  };

  const moveLane = (direction: -1 | 1) => {
    laneIndex.current = THREE.MathUtils.clamp(laneIndex.current + direction, 0, RUNNER_LANES.length - 1);
  };

  const takeHit = (event: any) => {
    if (isInvulnerable.current || phase !== "playing") return;
    if (!event.other.rigidBodyObject?.userData?.hazard) return;

    isInvulnerable.current = true;
    setInvulnerable(true);
    laneIndex.current = RUNNER_INITIAL_LANE;
    if (body.current) {
      body.current.setTranslation({ x: RUNNER_LANES[RUNNER_INITIAL_LANE], y: 0.05, z: RUNNER_PLAYER_Z }, true);
      body.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
    hitPlayer();
    if (invulnerabilityTimeout.current) clearTimeout(invulnerabilityTimeout.current);
    invulnerabilityTimeout.current = setTimeout(() => {
      isInvulnerable.current = false;
      setInvulnerable(false);
    }, 3000);
  };

  const reset = () => {
    if (!body.current) return;
    laneIndex.current = RUNNER_INITIAL_LANE;
    body.current.setTranslation({ x: RUNNER_LANES[RUNNER_INITIAL_LANE], y: 0.05, z: RUNNER_PLAYER_Z }, true);
    body.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
    isAirborne.current = false;
    isInvulnerable.current = false;
    setInvulnerable(false);
    setSliding(false);
    setSmoothedCameraPosition(new THREE.Vector3(0, 1.25, 3.1));
    setSmoothedCameraTarget(new THREE.Vector3(0, 0.95, -1.55));
  };

  useEffect(() => {
    const unsubscribeReset = useGame.subscribe((state) => state.phase, (value) => {
      if (value === "ready" || value === "home") reset();
    });
    const unsubscribeRunReset = useGame.subscribe((state) => state.runId, () => reset());
    const unsubscribeJump = subscribeKeys((state) => state.jump, (value) => value && jump());
    const unsubscribeSlide = subscribeKeys((state) => state.slide, (value) => value && slide());
    const unsubscribeLeft = subscribeKeys((state) => state.leftward, (value) => value && moveLane(-1));
    const unsubscribeRight = subscribeKeys((state) => state.rightward, (value) => value && moveLane(1));
    const unsubscribeAny = subscribeKeys(() => start());

    return () => {
      unsubscribeReset();
      unsubscribeRunReset();
      unsubscribeJump();
      unsubscribeSlide();
      unsubscribeLeft();
      unsubscribeRight();
      unsubscribeAny();
      if (slideTimeout.current) clearTimeout(slideTimeout.current);
      if (invulnerabilityTimeout.current) clearTimeout(invulnerabilityTimeout.current);
    };
  }, [subscribeKeys, start, world, rapier, sliding]);

  useFrame((state, delta) => {
    if (!body.current) return;
    const { forward, backward } = getKeys();
    const bodyPosition = body.current.translation();
    // Runner anchor: collisions and physics can never advance the character along the track.
    if (Math.abs(bodyPosition.z - RUNNER_PLAYER_Z) > 0.0001) {
      body.current.setTranslation({ x: bodyPosition.x, y: bodyPosition.y, z: RUNNER_PLAYER_Z }, true);
    }

    const groundProbe = { ...bodyPosition, y: bodyPosition.y + 0.12 };
    const groundHit = world.castRay(
      new rapier.Ray(groundProbe, { x: 0, y: -1, z: 0 }),
      0.3,
      true,
      undefined,
      undefined,
      undefined,
      body.current,
    );
    if (groundHit && groundHit.timeOfImpact < 0.25 && body.current.linvel().y <= 0.05) {
      isAirborne.current = false;
    }
    const horizontalDistance = RUNNER_LANES[laneIndex.current] - bodyPosition.x;
    const horizontalSpeed = THREE.MathUtils.clamp(horizontalDistance * 12, -5, 5);

    // Lane controller: the character can only occupy one of four invisible track lanes.
    const currentVelocity = body.current.linvel();
    body.current.setLinvel(
      { x: Math.abs(horizontalDistance) > 0.02 ? horizontalSpeed : 0, y: currentVelocity.y, z: 0 },
      true,
    );

    const isChangingLane = Math.abs(horizontalDistance) > 0.04;
    const isMoving = phase === "playing" || isChangingLane;
    if (isMoving !== moving) setMoving(isMoving);
    if (horizontalDistance > 0.04) setFacing("right");
    else if (horizontalDistance < -0.04) setFacing("left");
    else if (phase === "playing" || forward) setFacing("up");
    else if (backward) setFacing("down");

    const cameraPosition = new THREE.Vector3(0, 1.2, 3.1);
    const cameraTarget = new THREE.Vector3(0, 0.95, -1.55);
    smoothedCameraPosition.lerp(cameraPosition, 5 * delta);
    smoothedCameraTarget.lerp(cameraTarget, 5 * delta);
    state.camera.position.copy(smoothedCameraPosition);
    state.camera.lookAt(smoothedCameraTarget);

    if (bodyPosition.y < -4) restart();
  });

  return (
    <RigidBody
      ref={body}
      canSleep={false}
      colliders={false}
      enabledTranslations={[true, true, false]}
      enabledRotations={[false, false, false]}
      restitution={0}
      friction={1}
      linearDamping={4}
      angularDamping={1}
      onIntersectionEnter={takeHit}
      position={[RUNNER_LANES[RUNNER_INITIAL_LANE], 0.05, RUNNER_PLAYER_Z]}
    >
      {/* Capsule collider: a standing character, unlike the ball used in the original game. */}
      <CapsuleCollider
        key={sliding ? "sliding" : "standing"}
        args={sliding ? [0.18, 0.22] : [0.36, 0.22]}
        position={[0, sliding ? 0.4 : 0.58, 0]}
      />
      <CharacterSprite facing={facing} moving={moving} sliding={sliding} invulnerable={invulnerable} />
    </RigidBody>
  );
};

export default Player;
