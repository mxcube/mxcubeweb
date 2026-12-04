import logging
from typing import ClassVar

# This needs to be a direct import of DataPublisher otherwise
# the is instance check fails due to different "import paths" It
# works because mxcubecore adds mxcubecore.HardwareObjects to
# sys path in __init__.py
import DataPublisher
import gevent
import redis
from mxcubecore.BaseHardwareObjects import HardwareObjectState

from mxcubeweb.core.adapter.adapter_base import AdapterBase
from mxcubeweb.core.models.configmodels import ResourceHandlerConfigModel

# Points are sent to the UI in batches, at most every FLUSH_INTERVAL seconds
FLUSH_INTERVAL = 0.1

resource_handler_config = ResourceHandlerConfigModel(
    name="data_publisher",
    attributes=["data", "sources"],
)


class DataPublisherAdapter(AdapterBase):
    """Streams data publisher sources to the UI.

    Socket.IO events (namespace /hwr):

    * ``data_publisher_source``: source description (start/stop)
    * ``data_publisher_data``: ``{"id", "x", "y", "z"}`` batch of new points
    * ``data_publisher_log``: ``{"id", "level", "message"}``
    """

    SUPPORTED_TYPES: ClassVar[list[object]] = [DataPublisher.DataPublisher]

    def __init__(self, ho, role, app):
        super().__init__(ho, role, app, resource_handler_config)
        self._buffer = {}
        self._flush_task = None

        ho.connect("source", self._source_handler)
        ho.connect("data", self._data_handler)
        ho.connect("log", self._log_handler)

    def _emit(self, event, data):
        self.app.server.emit(event, data, namespace="/hwr")

    def _source_handler(self, desc):
        self._flush()
        self._emit("data_publisher_source", desc)

    def _data_handler(self, data):
        buf = self._buffer.setdefault(data["id"], {"id": data["id"], "x": [], "y": []})
        buf["x"].extend(data["x"])
        buf["y"].extend(data["y"])
        if data.get("z"):
            buf.setdefault("z", []).extend(data["z"])

        if not self._flush_task:
            self._flush_task = gevent.spawn_later(FLUSH_INTERVAL, self._timed_flush)

    def _log_handler(self, record):
        self._emit("data_publisher_log", record)

    def _timed_flush(self):
        self._flush_task = None
        self._flush()

    def _flush(self):
        """Send the buffered points now, cancelling a pending timed flush."""
        if self._flush_task:
            self._flush_task.kill(block=False)
            self._flush_task = None
        buffer, self._buffer = self._buffer, {}
        for data in buffer.values():
            self._emit("data_publisher_data", data)

    def state(self):
        return HardwareObjectState.READY.name

    def sources(self) -> dict:
        """All sources with their data, keyed by id."""
        try:
            return {d["id"]: d for d in self._ho.get_description(include_data=True)}
        except redis.RedisError:
            logging.getLogger("MX3.HWR").warning("Data publisher: Redis unavailable")
            return {}
