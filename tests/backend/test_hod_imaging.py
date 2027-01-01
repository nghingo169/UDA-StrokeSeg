from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.api.deps import CurrentUser
from app.api.study_access import can_read_working_mask


def test_hod_cannot_read_imaging_without_a_room():
    db = Mock()
    with pytest.raises(HTTPException) as error:
        can_read_working_mask(db, uuid4(), CurrentUser(role="hod", id="1"))
    assert error.value.status_code == 403
    db.execute.assert_not_called()


@pytest.mark.parametrize("member", [True, False])
def test_hod_imaging_checks_membership_for_this_study(member):
    db = Mock()
    db.execute.return_value.scalar_one.return_value = member
    study = uuid4()
    user = CurrentUser(role="hod", id="1")
    if member:
        assert can_read_working_mask(db, study, user, "room")
    else:
        with pytest.raises(HTTPException) as error:
            can_read_working_mask(db, study, user, "room")
        assert error.value.status_code == 403
    assert db.execute.call_args.args[1] == {"study": study, "user_id": "1", "consultation": "room"}

