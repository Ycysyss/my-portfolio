/* eslint-disable react/no-unknown-property */
'use client';
import { useEffect, useRef, useState } from 'react';
import { Canvas, extend, useFrame } from '@react-three/fiber';
import { useGLTF, Environment, Lightformer } from '@react-three/drei';
import { BallCollider, CuboidCollider, Physics, RigidBody, useRopeJoint, useSphericalJoint } from '@react-three/rapier';
import { MeshLineGeometry, MeshLineMaterial } from 'meshline';
// 使用 ?url 导入确保获得资源路径字符串，再基于 import.meta.url 转为相对路径
// 这样在 iframe 子目录中加载时，路径能正确解析
import cardGLBUrl from './assets/lanyard/card.glb?url';
// 将 Vite 生成的绝对路径转为基于当前脚本位置的相对路径
function toRelativeUrl(absolutePath) {
  if (!absolutePath.startsWith('/')) return absolutePath;
  return '.' + absolutePath;
}

const cardGLB = toRelativeUrl(cardGLBUrl);
import * as THREE from 'three';
import './Lanyard.css';

extend({ MeshLineGeometry, MeshLineMaterial });

/**
 * Lanyard 3D 工牌绳组件
 * 
 * 可配置 Props:
 * - position: 相机位置 [x, y, z]，默认 [0, 0, 30]
 * - gravity: 重力 [x, y, z]，默认 [0, -40, 0]
 * - fov: 相机视场角，默认 20
 * - transparent: 是否透明背景，默认 true
 * - cardName: 卡片上的名字
 * - cardTitle: 卡片上的职位
 * - cardBio: 卡片上的简介
 * - cardAvatar: 卡片头像 URL
 */
export default function Lanyard({
  position = [0, 0, 30],
  gravity = [0, -40, 0],
  fov = 20,
  transparent = true,
}) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 预热逻辑：等物理引擎稳定后再显示
  useEffect(() => {
    var warmupTime = 2000;
    var timer = setTimeout(function() {
      var wrapper = document.querySelector('.lanyard-wrapper');
      if (wrapper && !wrapper.classList.contains('lanyard-stable')) {
        wrapper.classList.add('lanyard-stable');
        window.parent.postMessage({ type: 'lanyard-ready' }, '*');
      }
    }, warmupTime);
    // 兜底：5秒后强制显示
    var fallback = setTimeout(function() {
      var wrapper = document.querySelector('.lanyard-wrapper');
      if (wrapper && !wrapper.classList.contains('lanyard-stable')) {
        wrapper.classList.add('lanyard-stable');
        window.parent.postMessage({ type: 'lanyard-ready' }, '*');
      }
    }, 5000);
    return function() {
      clearTimeout(timer);
      clearTimeout(fallback);
    };
  }, []);

  return (
    <div className="lanyard-wrapper">
      <Canvas
        camera={{ position, fov }}
        dpr={[1, isMobile ? 1.5 : 2]}
        gl={{ alpha: transparent }}
        onCreated={({ gl }) =>
          gl.setClearColor(new THREE.Color(0x000000), transparent ? 0 : 1)
        }
      >
        <ambientLight intensity={Math.PI} />
        <Physics gravity={gravity} timeStep={isMobile ? 1 / 30 : 1 / 60} numSolverIterations={8} numAdditionalFrictionIterations={4}>
          <Band isMobile={isMobile} />
        </Physics>
        <Environment blur={0.75}>
          <Lightformer
            intensity={2}
            color="white"
            position={[0, -1, 5]}
            rotation={[0, 0, Math.PI / 3]}
            scale={[100, 0.1, 1]}
          />
          <Lightformer
            intensity={3}
            color="white"
            position={[-1, -1, 1]}
            rotation={[0, 0, Math.PI / 3]}
            scale={[100, 0.1, 1]}
          />
          <Lightformer
            intensity={3}
            color="white"
            position={[1, 1, 1]}
            rotation={[0, 0, Math.PI / 3]}
            scale={[100, 0.1, 1]}
          />
          <Lightformer
            intensity={10}
            color="white"
            position={[-10, 0, 14]}
            rotation={[0, Math.PI / 2, Math.PI / 3]}
            scale={[100, 10, 1]}
          />
        </Environment>
      </Canvas>
    </div>
  );
}

/**
 * 绳索 + 卡片子组件
 */
function Band({ maxSpeed = 50, minSpeed = 0, isMobile = false }) {
  const band = useRef();
  const fixed = useRef();
  const j1 = useRef();
  const j2 = useRef();
  const j3 = useRef();
  const card = useRef();

  const vec = new THREE.Vector3();
  const ang = new THREE.Vector3();
  const rot = new THREE.Vector3();
  const dir = new THREE.Vector3();

  const segmentProps = {
    type: 'dynamic',
    canSleep: true,
    colliders: false,
    angularDamping: 2,
    linearDamping: 2,
  };

  // 加载 GLB 卡片模型
  const { nodes } = useGLTF(cardGLB);

  const [curve] = useState(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ])
  );

  const [dragged, drag] = useState(false);
  const [hovered, hover] = useState(false);

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 1]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 1]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 1]);
  useSphericalJoint(j3, card, [[0, 0, 0], [0, 1.5, 0]]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = dragged ? 'grabbing' : 'grab';
      return () => void (document.body.style.cursor = 'auto');
    }
  }, [hovered, dragged]);

  useFrame((state, delta) => {
    if (dragged) {
      vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      dir.copy(vec).sub(state.camera.position).normalize();
      vec.add(dir.multiplyScalar(state.camera.position.length()));
      [card, j1, j2, j3, fixed].forEach((ref) => ref.current?.wakeUp());
      card.current?.setNextKinematicTranslation({
        x: vec.x - dragged.x,
        y: vec.y - dragged.y,
        z: vec.z - dragged.z,
      });
    }
    if (fixed.current) {
      [j1, j2].forEach((ref) => {
        if (!ref.current.lerped)
          ref.current.lerped = new THREE.Vector3().copy(ref.current.translation());
        const clampedDistance = Math.max(
          0.1,
          Math.min(1, ref.current.lerped.distanceTo(ref.current.translation()))
        );
        ref.current.lerped.lerp(
          ref.current.translation(),
          delta * (minSpeed + clampedDistance * (maxSpeed - minSpeed))
        );
      });
      // ORIG_CURVE_START
      // ORIG_CURVE_MID1
      // ORIG_CURVE_MID2
      // ORIG_CURVE_MID3
      const cardRot = card.current.rotation();
      const clipLocalPos = new THREE.Vector3(0, 1.4 * 3.8, 0);
      clipLocalPos.applyEuler(new THREE.Euler(cardRot.x, cardRot.y, cardRot.z));
      const clipWorldPos = cardPos.clone().add(clipLocalPos);
      
      curve.points[0].copy(clipWorldPos);
      curve.points[1].copy(j3.current.translation());
      curve.points[2].copy(j2.current.lerped);
      curve.points[3].copy(j1.current.lerped);
      curve.points[4] ? curve.points[4].copy(fixed.current.translation()) : curve.points.push(fixed.current.translation().clone());
      band.current.geometry.setPoints(curve.getPoints(isMobile ? 20 : 40));
      ang.copy(card.current.angvel());
      rot.copy(card.current.rotation());
      // Dampen angular velocity to reduce card wobble after release
      card.current.setAngvel({ x: ang.x * 0.7, y: (ang.y - rot.y * 0.25) * 0.7, z: ang.z * 0.7 });
    }
  });

  curve.curveType = 'chordal';

  return (
    <>
      <group position={[0, 4, 0]}>
        <RigidBody ref={fixed} {...segmentProps} type="fixed" colliders={false} />
        <RigidBody position={[0.5, 0, 0]} ref={j1} {...segmentProps}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1, 0, 0]} ref={j2} {...segmentProps}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.5, 0, 0]} ref={j3} {...segmentProps}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[2, 0, 0]}
          ref={card}
          {...segmentProps}
          linearDamping={6}
          angularDamping={6}
          type={dragged ? 'kinematicPosition' : 'dynamic'}
        >
          <CuboidCollider args={[1.0, 1.4, 0.01]} />
          <group
            scale={3.8}
            position={[0, -1.2, -0.05]}
            onPointerOver={() => hover(true)}
            onPointerOut={() => hover(false)}
            onPointerUp={(e) => (
              e.target.releasePointerCapture(e.pointerId), drag(false)
            )}
            onPointerDown={(e) => (
              e.target.setPointerCapture(e.pointerId),
              drag(
                new THREE.Vector3()
                  .copy(e.point)
                  .sub(vec.copy(card.current.translation()))
              )
            )}
          >
            {/* 使用 GLB 模型渲染卡片 */}
            <mesh geometry={nodes.card.geometry}>
              <meshPhysicalMaterial
                map={nodes.card.material.map}
                map-anisotropy={16}
                clearcoat={1}
                clearcoatRoughness={0.15}
                roughness={0.3}
                metalness={0.6}
              />
            </mesh>
            {/* 金属夹 */}
            <mesh geometry={nodes.clip.geometry} material={nodes.clip.material} />
            {/* 金属环 */}
            <mesh geometry={nodes.clamp.geometry} material={nodes.clamp.material} />
          </group>
        </RigidBody>
      </group>
      <mesh ref={band}>
        <meshLineGeometry />
        <meshLineMaterial
          color="#c0c8d4"
          depthTest={true}
          transparent
          opacity={0.95}
          resolution={isMobile ? [1000, 2000] : [1000, 1000]}
          lineWidth={1.5}
        />
      </mesh>
    </>
  );
}

