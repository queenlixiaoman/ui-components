import { forwardRef, useImperativeHandle, useRef, useState, useEffect, useId } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Autoplay, Pagination } from 'swiper/modules'

// 导入 Swiper 样式
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

import styles from './Carousel.module.css'
import CarouselLightbox from './CarouselLightbox'

/**
 * 通用轮播图组件
 *
 * @param {Object} props
 * @param {Array<{id: string|number, src: string, alt: string}>} props.images - 图片列表
 * @param {boolean} [props.showNavigation=true] - 是否显示左右箭头
 * @param {boolean|Object} [props.autoplay=false] - 自动播放配置，可传 {delay: 3000}
 * @param {boolean} [props.showPreview=false] - 是否显示左右预览图
 * @param {boolean} [props.lightbox=false] - 是否支持点击放大
 * @param {boolean} [props.galleryMode=false] - 放大时是否使用画廊模式（需配合 lightbox）
 * @param {function} [props.onImageClick] - 自定义点击回调 (index, image) => void
 * @param {function} [props.renderOverlay] - 自定义图片覆盖层 (image, index) => ReactNode
 * @param {string|number} [props.height='400px'] - 轮播图高度
 * @param {string|number} [props.mobileHeight] - 移动端高度（默认与 height 相同）
 * @param {string|number} [props.previewWidth='100px'] - 预览图宽度
 * @param {string|number} [props.previewHeight] - 预览图高度（默认为轮播图高度的60%）
 * @param {boolean} [props.hidePreviewOnMobile=true] - 移动端是否隐藏预览图
 * @param {boolean} [props.hideNavigationOnMobile=false] - 移动端是否隐藏箭头
 * @param {boolean} [props.loop=true] - 是否循环播放
 * @param {boolean} [props.pagination=false] - 是否显示分页指示器
 * @param {function} [props.onSlideChange] - 幻灯片切换回调 (index) => void
 * @param {string} [props.className] - 自定义类名
 * @param {string} [props.borderRadius='8px'] - 轮播图圆角
 * @param {function} [props.renderPrevButton] - 自定义上一张按钮 (props) => ReactNode
 * @param {function} [props.renderNextButton] - 自定义下一张按钮 (props) => ReactNode
 */
const Carousel = forwardRef(({
  images = [],
  showNavigation = true,
  autoplay = false,
  showPreview = false,
  lightbox = false,
  galleryMode = false,
  onImageClick,
  renderOverlay,
  height = '400px',
  mobileHeight,
  previewWidth = '100px',
  previewHeight,
  hidePreviewOnMobile = true,
  hideNavigationOnMobile = false,
  loop = true,
  pagination = false,
  onSlideChange,
  className = '',
  borderRadius = '8px',
  renderPrevButton,
  renderNextButton
}, ref) => {
  const swiperRef = useRef(null)
  const galleryInstanceRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [isClient, setIsClient] = useState(false)

  // 生成唯一 ID 用于自定义导航按钮
  const uniqueId = useId()
  const prevButtonId = `carousel-prev-${uniqueId}`
  const nextButtonId = `carousel-next-${uniqueId}`
  const useCustomNav = renderPrevButton || renderNextButton

  useEffect(() => {
    setIsClient(true)
  }, [])

  // 画廊模式初始化
  useEffect(() => {
    if (!isClient || !galleryMode || !lightbox) return

    const initGallery = async () => {
      try {
        const [
          { default: lightGallery },
          { default: lgThumbnail },
          { default: lgZoom },
        ] = await Promise.all([
          import('lightgallery'),
          import('lightgallery/plugins/thumbnail'),
          import('lightgallery/plugins/zoom'),
        ])

        await Promise.all([
          import('lightgallery/css/lightgallery.css'),
          import('lightgallery/css/lg-zoom.css'),
          import('lightgallery/css/lg-thumbnail.css'),
        ])

        // 创建隐藏的画廊容器
        const galleryContainer = document.getElementById(`carousel-gallery-${images[0]?.id}`)
        if (galleryContainer && !galleryInstanceRef.current) {
          galleryInstanceRef.current = lightGallery(galleryContainer, {
            plugins: [lgThumbnail, lgZoom],
            speed: 500,
            download: false,
            thumbnail: true,
            zoom: true,
          })
        }
      } catch (error) {
        console.error('Failed to initialize LightGallery:', error)
      }
    }

    const timer = setTimeout(initGallery, 100)
    return () => {
      clearTimeout(timer)
      if (galleryInstanceRef.current) {
        try {
          galleryInstanceRef.current.destroy()
        } catch (error) {
          console.error('Error destroying LightGallery:', error)
        }
        galleryInstanceRef.current = null
      }
    }
  }, [images, isClient, galleryMode, lightbox])

  // 暴露给父组件的方法
  useImperativeHandle(ref, () => ({
    pauseAutoplay: () => {
      if (swiperRef.current?.autoplay) {
        swiperRef.current.autoplay.stop()
      }
    },
    resumeAutoplay: () => {
      if (swiperRef.current?.autoplay) {
        swiperRef.current.autoplay.start()
      }
    },
    slideTo: (index) => {
      swiperRef.current?.slideTo(index)
    },
    getActiveIndex: () => activeIndex,
  }))

  // 处理幻灯片切换
  const handleSlideChange = (swiper) => {
    const index = swiper.realIndex
    setActiveIndex(index)
    onSlideChange?.(index)
  }

  // 处理图片点击
  const handleImageClick = (index) => {
    const image = images[index]

    // 如果有自定义点击回调
    if (onImageClick) {
      onImageClick(index, image)
      return
    }

    // 如果启用了 lightbox
    if (lightbox) {
      if (galleryMode && galleryInstanceRef.current) {
        // 画廊模式
        swiperRef.current?.autoplay?.stop()
        galleryInstanceRef.current.openGallery(index)
      } else {
        // 简单放大模式
        setLightboxIndex(index)
        setLightboxOpen(true)
      }
    }
  }

  // 关闭 lightbox
  const handleCloseLightbox = () => {
    setLightboxOpen(false)
    swiperRef.current?.autoplay?.start()
  }

  // 构建 autoplay 配置
  const autoplayConfig = autoplay
    ? {
      delay: typeof autoplay === 'object' ? autoplay.delay : 4000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true,
      ...(typeof autoplay === 'object' ? autoplay : {})
    }
    : false

  // 获取预览图
  const prevIndex = activeIndex === 0 ? images.length - 1 : activeIndex - 1
  const nextIndex = activeIndex === images.length - 1 ? 0 : activeIndex + 1
  const prevImage = images[prevIndex]
  const nextImage = images[nextIndex]

  if (!images || images.length === 0) {
    return null
  }

  const containerStyle = {
    '--carousel-height': typeof height === 'number' ? `${height}px` : height,
    '--carousel-mobile-height': mobileHeight
      ? (typeof mobileHeight === 'number' ? `${mobileHeight}px` : mobileHeight)
      : (typeof height === 'number' ? `${height}px` : height),
    '--preview-width': typeof previewWidth === 'number' ? `${previewWidth}px` : previewWidth,
    '--preview-height': previewHeight
      ? (typeof previewHeight === 'number' ? `${previewHeight}px` : previewHeight)
      : undefined,
    '--border-radius': borderRadius,
  }

  // 构建响应式类名
  const containerClasses = [
    styles.container,
    hidePreviewOnMobile ? styles.hidePreviewMobile : '',
    hideNavigationOnMobile ? styles.hideNavMobile : '',
    className
  ].filter(Boolean).join(' ')

  return (
    <>
      <div
        className={containerClasses}
        style={containerStyle}
      >
        {/* 左侧预览图 */}
        {showPreview && images.length > 1 && (
          <div className={styles.previewLeft}>
            <div className={styles.previewImage}>
              <img
                src={prevImage.src}
                alt={prevImage.alt}
                className={styles.previewImg}
                loading="lazy"
              />
            </div>
          </div>
        )}

        {/* 主轮播区域 */}
        <div className={`${styles.carouselWrapper} ${showPreview ? styles.withPreview : ''}`}>
          <Swiper
            modules={[Navigation, Autoplay, Pagination]}
            spaceBetween={0}
            slidesPerView={1}
            centeredSlides={true}
            loop={loop && images.length > 2}
            autoplay={autoplayConfig}
            navigation={showNavigation ? (
              useCustomNav
                ? { prevEl: `#${prevButtonId}`, nextEl: `#${nextButtonId}` }
                : true
            ) : false}
            pagination={pagination ? { clickable: true, dynamicBullets: true } : false}
            grabCursor={true}
            onSwiper={(swiper) => {
              swiperRef.current = swiper
            }}
            onSlideChange={handleSlideChange}
            className={styles.swiper}
          >
            {images.map((image, index) => (
              <SwiperSlide key={image.id} className={styles.swiperSlide}>
                <div
                  className={`${styles.imageContainer} ${lightbox || onImageClick ? styles.clickable : ''}`}
                  onClick={() => handleImageClick(index)}
                  role={lightbox || onImageClick ? 'button' : undefined}
                  tabIndex={lightbox || onImageClick ? 0 : undefined}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && (lightbox || onImageClick)) {
                      e.preventDefault()
                      handleImageClick(index)
                    }
                  }}
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    className={styles.image}
                    loading={index < 2 ? 'eager' : 'lazy'}
                  />
                  {/* 自定义覆盖层或默认覆盖层 */}
                  {renderOverlay ? (
                    renderOverlay(image, index)
                  ) : lightbox && (
                    <div className={styles.overlay}>
                      <span className={styles.zoomIcon}>🔍</span>
                      <span>点击查看大图</span>
                    </div>
                  )}
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* 自定义导航按钮 */}
          {showNavigation && useCustomNav && (
            <>
              <div id={prevButtonId} className={styles.customPrevButton}>
                {renderPrevButton ? renderPrevButton({ onClick: () => swiperRef.current?.slidePrev() }) : null}
              </div>
              <div id={nextButtonId} className={styles.customNextButton}>
                {renderNextButton ? renderNextButton({ onClick: () => swiperRef.current?.slideNext() }) : null}
              </div>
            </>
          )}
        </div>

        {/* 右侧预览图 */}
        {showPreview && images.length > 1 && (
          <div className={styles.previewRight}>
            <div className={styles.previewImage}>
              <img
                src={nextImage.src}
                alt={nextImage.alt}
                className={styles.previewImg}
                loading="lazy"
              />
            </div>
          </div>
        )}
      </div>

      {/* 画廊模式的隐藏容器 */}
      {galleryMode && lightbox && (
        <div id={`carousel-gallery-${images[0]?.id}`} style={{ display: 'none' }}>
          {images.map((image) => (
            <a
              key={image.id}
              href={image.src}
              data-sub-html={`<h4>${image.alt}</h4>`}
            >
              <img src={image.src} alt={image.alt} />
            </a>
          ))}
        </div>
      )}

      {/* 简单 Lightbox 弹窗 */}
      {lightbox && !galleryMode && (
        <CarouselLightbox
          images={images}
          currentIndex={lightboxIndex}
          isOpen={lightboxOpen}
          onClose={handleCloseLightbox}
          onIndexChange={setLightboxIndex}
        />
      )}
    </>
  )
})

Carousel.displayName = 'Carousel'

export default Carousel
