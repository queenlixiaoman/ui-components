import { useEffect, useState } from 'react'
import styles from './CarouselLightbox.module.css'

/**
 * 轮播图 Lightbox 组件
 * 支持左右切换图片
 *
 * @param {Object} props
 * @param {Array} props.images - 图片列表
 * @param {number} props.currentIndex - 当前图片索引
 * @param {boolean} props.isOpen - 是否显示
 * @param {function} props.onClose - 关闭回调
 * @param {function} props.onIndexChange - 切换图片回调
 */
export default function CarouselLightbox({
  images = [],
  currentIndex = 0,
  isOpen,
  onClose,
  onIndexChange
}) {
  const [index, setIndex] = useState(currentIndex)

  // 同步外部 index
  useEffect(() => {
    setIndex(currentIndex)
  }, [currentIndex])

  // ESC 键关闭 + 左右键切换
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.()
      } else if (e.key === 'ArrowLeft') {
        handlePrev()
      } else if (e.key === 'ArrowRight') {
        handleNext()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, index])

  const handlePrev = () => {
    const newIndex = index === 0 ? images.length - 1 : index - 1
    setIndex(newIndex)
    onIndexChange?.(newIndex)
  }

  const handleNext = () => {
    const newIndex = index === images.length - 1 ? 0 : index + 1
    setIndex(newIndex)
    onIndexChange?.(newIndex)
  }

  if (!isOpen || images.length === 0) return null

  const currentImage = images[index]

  return (
    <div className={styles.overlay} onClick={onClose}>
      {/* 关闭按钮 */}
      <button className={styles.closeBtn} onClick={onClose}>
        ✕
      </button>

      {/* 左箭头 */}
      {images.length > 1 && (
        <button
          className={`${styles.navBtn} ${styles.prevBtn}`}
          onClick={(e) => {
            e.stopPropagation()
            handlePrev()
          }}
        >
          ‹
        </button>
      )}

      {/* 图片容器 */}
      <div className={styles.imageContainer} onClick={(e) => e.stopPropagation()}>
        <img
          src={currentImage.src}
          alt={currentImage.alt}
          className={styles.image}
        />
      </div>

      {/* 右箭头 */}
      {images.length > 1 && (
        <button
          className={`${styles.navBtn} ${styles.nextBtn}`}
          onClick={(e) => {
            e.stopPropagation()
            handleNext()
          }}
        >
          ›
        </button>
      )}

      {/* 计数器 */}
      {images.length > 1 && (
        <div className={styles.counter}>
          {index + 1} / {images.length}
        </div>
      )}
    </div>
  )
}
