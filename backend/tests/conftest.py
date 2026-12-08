import pytest
from core.dependencies import get_mock_store


@pytest.fixture(autouse=True)
def reset_mock_db():
    get_mock_store().reset(reseed=True)