// src/components/news/HeroSlider.jsx
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";
import HeroPost from "./HeroPost";

// Swiper styles
import "swiper/css";
import "swiper/css/navigation";

export default function HeroSlider({ posts = [] }) {
  if (!posts.length) return null;

  return (
    <section className="mt-6 md:mt-8">
      <Swiper
        modules={[Autoplay, Navigation]}
        autoplay={{
          delay: 4000,
          disableOnInteraction: false,
        }}
        navigation
        loop={posts.length > 1}
        grabCursor
      >
        {posts.map((post) => (
          <SwiperSlide key={post._id}>
            <HeroPost post={post} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
