export function Gallery({ photos }) {
  return (
    <ul>
      {photos.map((p) => <li><img src={p.url} /></li>)}
    </ul>
  );
}
