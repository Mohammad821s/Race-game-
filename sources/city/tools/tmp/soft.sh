# runs node with a low priority, so that a game on this PC does not stutter:   bash soft.sh <script> [args]
MSYS_NO_PATHCONV=1 cmd.exe /d /c "start /b /wait /belownormal node --max-old-space-size=9000 $*"
