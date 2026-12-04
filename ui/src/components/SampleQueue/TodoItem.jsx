import { useState } from 'react';
import { Badge, Button } from 'react-bootstrap';

import { mountSample } from '../../actions/sampleChanger';
import {
  TASK_COLLECT_FAILED,
  TASK_COLLECT_WARNING,
  TASK_COLLECTED,
  TASK_RUNNING,
  TASK_UNCOLLECTED,
  taskStateVariant,
} from '../../constants';
import { useAppDispatch } from '../../ts-store';
import { getSampleName } from '../../utils';
import CurrentTree from './CurrentTree';
import styles from './Item.module.css';

// Badges of the collapsed row: how many tasks are in each state
const TASK_COUNTS = [
  { label: 'to do', states: [TASK_UNCOLLECTED] },
  { label: 'running', states: [TASK_RUNNING] },
  { label: 'done', states: [TASK_COLLECTED] },
  { label: 'failed', states: [TASK_COLLECT_FAILED, TASK_COLLECT_WARNING] },
];

/**
 * A queued sample and, when expanded, its tasks.
 *
 * @param {Object} props
 * @param {Object} props.sampleData
 * @param {boolean} props.mounted - Is the sample on the goniometer
 */
export default function TodoItem({ sampleData, mounted = false }) {
  const dispatch = useAppDispatch();
  const [expanded, setExpanded] = useState(mounted);

  if (!sampleData) {
    return null;
  }

  const { sampleID, tasks = [] } = sampleData;
  const labelID = `queue-sample-${sampleID}${mounted ? '-mounted' : ''}`;

  function toggle() {
    setExpanded(!expanded);
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  }

  function onMount(e) {
    e.stopPropagation();
    dispatch(mountSample(sampleData));
  }

  return (
    <div className={styles.nodeSample}>
      <div className={styles.taskHead}>
        {/* the whole row expands or collapses the sample's tasks */}
        <div
          role="button"
          tabIndex={0}
          aria-expanded={expanded}
          aria-labelledby={labelID}
          onClick={toggle}
          onKeyDown={onKeyDown}
          className={styles.nodeName}
          style={{ alignItems: 'center', cursor: 'pointer' }}
        >
          <i className={`fas fa-chevron-${expanded ? 'down' : 'right'} me-2`} />
          {mounted ? (
            <span id={labelID} className="me-auto fw-bold">
              Sample: {getSampleName(sampleData)}
            </span>
          ) : (
            <p id={labelID} className="pt-1 me-auto">
              <b>{`${sampleID} `}</b>
              {`${getSampleName(sampleData)}`}
            </p>
          )}
          {!expanded &&
            TASK_COUNTS.map(({ label, states }) => {
              const count = tasks.filter((t) =>
                states.includes(t.state),
              ).length;
              return (
                count > 0 && (
                  <Badge
                    key={label}
                    bg={taskStateVariant(states[0])}
                    className="me-2"
                    title={`${count} ${
                      count === 1 ? 'task' : 'tasks'
                    } ${label}`}
                  >
                    {count} {label}
                  </Badge>
                )
              );
            })}
          {!sampleData.checked && !mounted && (
            <Badge bg="success" className="me-2">
              Done
            </Badge>
          )}
          {mounted ? (
            <Badge bg="primary">Mounted</Badge>
          ) : (
            <Button variant="outline-secondary" size="sm" onClick={onMount}>
              Mount
            </Button>
          )}
        </div>
      </div>
      {expanded && <CurrentTree currentSample={sampleData} />}
    </div>
  );
}
