/* eslint-disable jsx-a11y/anchor-is-valid */
/* eslint-disable react/no-array-index-key */
import { Button, Table } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';

import { showTaskForm } from '../../actions/taskForm';
import { collectionKey } from '../DataPublisher/collection';
import DataPublisherPlot from '../DataPublisher/DataPublisherPlot';
import TooltipTrigger from '../TooltipTrigger';
import styles from './Item.module.css';
import TaskItemContainer from './TaskItemContainer';

function TaskItem(props) {
  const { data, index, sampleId } = props;
  const wedges = data.type === 'Interleaved' ? data.parameters.wedges : [data];

  const dispatch = useDispatch();
  const shapes = useSelector((state) => state.shapes);

  function handleParamsTableClick() {
    const { type, parameters } = data;

    if (parameters.helical) {
      dispatch(showTaskForm('Helical', sampleId, data, parameters.shape));
    } else if (parameters.mesh) {
      const shape = shapes.shapes[parameters.shape];
      data.parameters.cell_count = shape.numCols * shape.numRows;
      dispatch(showTaskForm('Mesh', sampleId, data, parameters.shape));
    } else {
      // Other types are tasks with their own DATA_MODEL
      const form = ['DataCollection', 'Interleaved'].includes(type)
        ? type
        : 'Generic';
      dispatch(showTaskForm(form, sampleId, data, parameters.shape));
    }
  }

  function pointIDString() {
    let res = '';

    wedges.forEach((wedge) => {
      if (
        wedge.parameters.shape !== -1 &&
        !res.includes(`${wedge.parameters.shape}`)
      ) {
        try {
          res += `${shapes.shapes[wedge.parameters.shape].name}`;
        } catch {
          res = String(res);
        }
      }
    });

    if (res !== '') {
      res += ':';
    }

    return `${res} `;
  }

  return (
    <TaskItemContainer
      index={index}
      data={data}
      pointIDString={pointIDString()}
    >
      <div className={styles.taskBody}>
        {wedges.map((wedge, i) => {
          const { parameters } = wedge;
          const { fileName, path = '' } = parameters;
          const pathEndPart = path.slice(-40);

          return (
            <div key={`wedge-${i}`}>
              <div
                className={styles.dataPath}
                style={{ paddingTop: i > 0 ? '1.5em' : '0.5em' }}
              >
                <b>Path:</b>
                <TooltipTrigger
                  id="wedge-path-tooltip"
                  tooltipContent={
                    <>
                      {path}/{fileName}
                    </>
                  }
                >
                  <a style={{ flexGrow: 1 }}>
                    ...{pathEndPart.slice(pathEndPart.indexOf('/'))}/{fileName}
                  </a>
                </TooltipTrigger>
                <Button
                  variant="outline-secondary"
                  style={{ width: '3em' }}
                  title="Copy path"
                  onClick={() => {
                    navigator.clipboard.writeText(path);
                  }}
                >
                  <i className="fa fa-copy" aria-hidden="true" />
                </Button>
              </div>

              <Table
                striped
                bordered
                hover
                onClick={handleParamsTableClick}
                className={styles.taskParametersTable}
              >
                <thead>
                  <tr>
                    {parameters.osc_start !== null && <th>Start &deg; </th>}
                    {parameters.osc_range !== null && <th>Osc. &deg; </th>}
                    <th>t (s)</th>
                    <th># Img</th>
                    <th>T (%)</th>
                    <th>Res. (&Aring;)</th>
                    <th>E (keV)</th>
                    {parameters.kappa_phi !== null && <th>&phi; &deg;</th>}
                    {parameters.kappa !== null && <th>&kappa; &deg;</th>}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {parameters.osc_start !== null && (
                      <td>
                        <a>{parameters.osc_start.toFixed(2)}</a>
                      </td>
                    )}
                    {parameters.osc_range !== null && (
                      <td>
                        <a>{parameters.osc_range.toFixed(2)}</a>
                      </td>
                    )}
                    <td>
                      <a>{parameters.exp_time.toFixed(6)}</a>
                    </td>
                    <td>
                      <a>{parameters.num_images}</a>
                    </td>
                    <td>
                      <a>{parameters.transmission.toFixed(2)}</a>
                    </td>
                    <td>
                      <a>{parameters.resolution.toFixed(3)}</a>
                    </td>
                    <td>
                      <a>{parameters.energy.toFixed(4)}</a>
                    </td>
                    {parameters.kappa_phi !== null && (
                      <td>
                        <a>{parameters.kappa_phi.toFixed(2)}</a>
                      </td>
                    )}
                    {parameters.kappa !== null && (
                      <td>
                        <a>{parameters.kappa.toFixed(2)}</a>
                      </td>
                    )}
                  </tr>
                </tbody>
              </Table>
              <DataPublisherPlot
                collection={collectionKey(
                  path,
                  parameters.prefix,
                  parameters.run_number,
                )}
                height={160}
                showLog={false}
                className={styles.taskPlot}
              />
            </div>
          );
        })}
      </div>
    </TaskItemContainer>
  );
}

export default TaskItem;
