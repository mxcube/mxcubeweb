import gevent


def _adapter():
    """Adapter without hardware object, recording what it emits."""
    from mxcubeweb.core.adapter.data_publisher_adapter import DataPublisherAdapter

    adapter = DataPublisherAdapter.__new__(DataPublisherAdapter)
    adapter._buffer = {}
    adapter._flush_task = None
    adapter.emitted = []
    adapter._emit = lambda event, data: adapter.emitted.append((event, data))
    return adapter


def _point(x):
    return {"id": "s", "x": [x], "y": [x], "z": None}


def test_points_are_sent_in_one_timed_batch(client):
    adapter = _adapter()
    adapter._data_handler(_point(1))
    adapter._data_handler(_point(2))
    assert adapter.emitted == []

    gevent.sleep(0.2)
    assert adapter.emitted == [
        ("data_publisher_data", {"id": "s", "x": [1, 2], "y": [1, 2]})
    ]
    assert adapter._flush_task is None


def test_source_event_flushes_first_and_cancels_the_timer(client):
    adapter = _adapter()
    adapter._data_handler(_point(1))
    adapter._source_handler({"id": "s", "running": True})
    adapter._data_handler(_point(2))

    gevent.sleep(0.2)
    assert [event for event, _ in adapter.emitted] == [
        "data_publisher_data",
        "data_publisher_source",
        "data_publisher_data",
    ]
    assert [data["x"] for event, data in adapter.emitted if event.endswith("data")] == [
        [1],
        [2],
    ]
