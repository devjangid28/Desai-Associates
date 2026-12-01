export const featuredProjects = [
  {
    id: 'desai-associates',
    index: '01',
    name: 'Desai Associates',
    location: 'Interior Design Studio',
    href: '#about',
    video: '/videos/project-j_src.mp4',
    image: '/images/project-j_poster.webp',
    srcset: [
      { w: 500, src: '/images/project-j_poster-500.webp' },
      { w: 800, src: '/images/project-j_poster-800.webp' },
      { w: 1080, src: '/images/project-j_poster-1080.webp' },
      { w: 1600, src: '/images/project-j_poster-1600.webp' },
      { w: 2000, src: '/images/project-j_poster-2000.webp' },
      { w: 2560, src: '/images/project-j_poster.webp' },
    ],
  },
  {
    id: 'signature-interiors',
    index: '02',
    name: 'Signature Interiors',
    location: 'Private Residences',
    href: '#collection',
    video: null,
    image: '/images/project-s-1.webp',
    srcset: [
      { w: 500, src: '/images/project-s-1-500.webp' },
      { w: 800, src: '/images/project-s-1-800.webp' },
      { w: 1080, src: '/images/project-s-1-1080.webp' },
      { w: 1600, src: '/images/project-s-1-1600.webp' },
      { w: 2000, src: '/images/project-s-1-2000.webp' },
      { w: 2560, src: '/images/project-s-1.webp' },
    ],
  },
]

export function getFeaturedProject() {
  if (typeof window === 'undefined') return featuredProjects[0]
  const id = new URLSearchParams(window.location.search).get('featured')
  return featuredProjects.find((p) => p.id === id) || featuredProjects[0]
}
