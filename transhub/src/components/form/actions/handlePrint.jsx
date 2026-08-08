export const handlePrint = (props) => {
  const { id, slug } = props;
  const printPath = `/desk/print/${slug}/${id}`;
  window.open(printPath, "_blank");
};
