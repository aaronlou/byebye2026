interface BookChannelIntroProps {
  onCompose: () => void;
}

/** 「一本书」频道的开场白：只在切到这个频道时出现。 */
export function BookChannelIntro({ onCompose }: BookChannelIntroProps) {
  return (
    <section className="channel" aria-labelledby="book-channel-title">
      <p className="channel__eyebrow">一本书</p>
      <h2 className="channel__title" id="book-channel-title">
        今年读过最好的一本书，是哪一本？
      </h2>
      <p className="channel__text">
        留下书名和几句想说的话。那些让你停下来的句子，也值得被另一个人读到。
      </p>
      <button className="button button--compact channel__cta" type="button" onClick={onCompose}>
        分享一本书
      </button>
    </section>
  );
}
