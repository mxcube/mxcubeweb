/** Same key as mxcubecore.model.data_publisher.collection_key. */
export function collectionKey(
  directory: string,
  prefix: string,
  runNumber: number | string,
): string {
  let dir = directory;
  while (dir.endsWith('/')) {
    dir = dir.slice(0, -1);
  }
  return `${dir}/${prefix}_${runNumber}`;
}
