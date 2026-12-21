import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export function CinematicCamera() {
  const { camera, gl } = useThree();
  const [hasInteracted, setHasInteracted] = useState(false);
  
  // Normal position from OrbitControls log
  const targetPos = new THREE.Vector3(-1.287, -0.113, 1.325);
  
  // Zoomed in position for premium entrance - cinematic close-up on the chest area
  const zoomedPos = new THREE.Vector3(0.2, 0.3, 0.6);
  
  const vec = new THREE.Vector3();
  const lookAtTarget = new THREE.Vector3();
  const initialLookAt = new THREE.Vector3(0, 0.2, 0); // Focus on chest initially
  const finalLookAt = new THREE.Vector3(0, 0, 0); // Focus on center finally

  useEffect(() => {
    // Initial zoomed in
    camera.position.copy(zoomedPos);
    camera.lookAt(initialLookAt);
    
    const handleInteraction = () => setHasInteracted(true);
    const canvas = gl.domElement;
    if (canvas) {
      canvas.addEventListener('mousedown', handleInteraction);
      canvas.addEventListener('touchstart', handleInteraction);
      canvas.addEventListener('wheel', handleInteraction);
    }

    return () => {
      if (canvas) {
        canvas.removeEventListener('mousedown', handleInteraction);
        canvas.removeEventListener('touchstart', handleInteraction);
        canvas.removeEventListener('wheel', handleInteraction);
      }
    };
  }, [camera, gl]);

  useFrame((state) => {
    if (hasInteracted) return;

    const section = document.getElementById('customizer-section');
    if (section) {
      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      let progress = 1 - (rect.top / viewportHeight);
      
      // Starts zooming out when section appears, finishes before it reaches the top
      let lerpFactor = (progress - 0.2) / 0.6;
      lerpFactor = Math.max(0, Math.min(1, lerpFactor));
      
      // Ultra-premium easing (Quartic for dramatic, buttery smooth deceleration)
      const easeInOutQuart = (t: number) => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
      const easedFactor = easeInOutQuart(lerpFactor);

      // Add a subtle, organic breathing float effect
      const time = state.clock.getElapsedTime();
      const floatY = Math.sin(time * 0.8) * 0.015;
      const floatX = Math.cos(time * 0.5) * 0.015;

      // Blend position between zoomed and target based on scroll
      vec.lerpVectors(zoomedPos, targetPos, easedFactor);
      vec.x += floatX;
      vec.y += floatY;

      // Apply with smooth dampening
      camera.position.lerp(vec, 0.08);

      // Sweeping pan effect: lookAt target also smoothly transitions
      lookAtTarget.lerpVectors(initialLookAt, finalLookAt, easedFactor);
      camera.lookAt(lookAtTarget);
    }
  });

  return null;
}
